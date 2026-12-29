/* First visit to the public preview in three clean browsers: time to homepage, a form
   submission, and screenshots. BROWSERS=chromium,firefox,webkit by default. */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as playwright from 'playwright';
import { findSite, SITE_URL } from './site.mjs';

const out = path.resolve( import.meta.dirname, '../qa-output' );
mkdirSync( out, { recursive: true } );
const results = [];
for ( const name of ( process.env.BROWSERS || 'chromium,firefox,webkit' ).split( ',' ) ) {
	const browser = await playwright[ name ].launch();
	const context = await browser.newContext( { viewport: { width: 1440, height: 900 } } );
	const page = await context.newPage();
	const problems = [];
	let phase = 'first visit';
	const hosts = new Set();
	const failedRequests = [];
	page.on( 'pageerror', ( e ) => problems.push( `${ phase }: ${ e.message.slice( 0, 200 ) }` ) );
	page.on( 'console', ( m ) => m.type() === 'error' && problems.push( `${ phase }: ${ m.text().slice( 0, 200 ) }` ) );
	page.on( 'request', ( r ) => /^https?:/.test( r.url() ) && hosts.add( new URL( r.url() ).host ) );
	page.on( 'requestfailed', ( r ) => failedRequests.push( `${ phase }: ${ r.resourceType() } ${ r.url().slice( 0, 160 ) } ${ r.failure()?.errorText }` ) );
	page.on( 'response', ( r ) => r.status() >= 400 && failedRequests.push( `${ phase }: ${ r.status() } ${ r.url().slice( 0, 160 ) }` ) );
	const result = { browser: name, version: browser.version() };
	try {
		const started = Date.now();
		await page.goto( SITE_URL, { waitUntil: 'load', timeout: 60_000 } );
		await page.waitForFunction( () => performance.getEntriesByName( 'preview-ready' ).length || document.body.classList.contains( 'is-stopped' ), null, { timeout: 150_000 } );
		result.firstVisitSeconds = +( ( Date.now() - started ) / 1000 ).toFixed( 1 );
		const site = await findSite( page, 20_000 );
		result.heading = await site.locator( 'h1' ).textContent();
		/* The films need H.264, which Playwright's Linux builds of Firefox and WebKit may lack. The stills stand in there. */
		result.plays = await site.evaluate( () => document.createElement( 'video' ).canPlayType( 'video/mp4; codecs="avc1.640028"' ) );
		await site.locator( '.hero__film.is-live' ).waitFor( { timeout: 20_000 } ).catch( () => {} );
		await page.waitForTimeout( 1200 );
		await page.screenshot( { path: path.join( out, `public-${ name }.png` ) } );
		result.film = await site.evaluate( async () => {
			const video = document.querySelector( '.film--growth video' );
			const at = async ( y ) => { scrollTo( { top: y, behavior: 'instant' } ); await new Promise( ( r ) => setTimeout( r, 1500 ) ); return +video.currentTime.toFixed( 2 ); };
			return { live: !! document.querySelector( '.hero__film.is-live' ), size: video.videoWidth, forward: await at( innerHeight * 0.6 ), back: await at( innerHeight * 0.2 ) };
		} );
		await site.evaluate( () => scrollTo( { top: innerHeight, behavior: 'instant' } ) );
		await page.waitForTimeout( 1500 );
		await page.screenshot( { path: path.join( out, `public-${ name }-drawing.png` ) } );
		await site.locator( '.film--consultation' ).evaluate( ( e ) => e.scrollIntoView( { block: 'center', behavior: 'instant' } ) );
		result.conversation = await site.waitForFunction( () => document.querySelector( '.film--consultation video' ).currentTime > 0.3, null, { timeout: 15_000 } ).then( () => 'plays', () => 'still' );
		await site.locator( '.service' ).nth( 1 ).getByRole( 'button' ).click();
		await site.locator( '.service' ).nth( 1 ).getByRole( 'link' ).click();
		await site.fill( '#sc_name', 'Test Person' );
		await site.fill( '#sc_business', 'Test Bakery' );
		await site.fill( '#sc_email', 'test@example.com' );
		await site.fill( '#sc_message', 'Hello' );
		result.service = await site.locator( '#sc_service' ).inputValue();
		await site.click( '.cf-submit' );
		await site.locator( '.cf-success' ).waitFor( { timeout: 20_000 } );
		result.submission = await site.locator( '.cf-success__title' ).textContent();
		const again = Date.now();
		phase = 'reload';
		await page.reload( { waitUntil: 'load' } );
		await page.waitForFunction( () => performance.getEntriesByName( 'preview-ready' ).length, null, { timeout: 120_000 } );
		result.repeatVisitSeconds = +( ( Date.now() - again ) / 1000 ).toFixed( 1 );
		result.adminBar = await ( await findSite( page, 20_000 ) ).locator( '#wpadminbar' ).count();
		const pageNow = await findSite( page, 20_000 );
		result.brokenImages = await pageNow.evaluate( async () => {
			const images = [ ...document.images ];
			images.forEach( ( image ) => { image.loading = 'eager'; } );
			await Promise.all( images.map( ( image ) => image.decode().catch( () => {} ) ) );
			return images.filter( ( image ) => ! image.naturalWidth ).map( ( image ) => image.currentSrc || image.src );
		} );
		/* Playground's service worker makes Firefox log one message, with no address, each
		   time the inner frame opens. Accept only that message, and only if everything loaded. */
		const unexpected = problems.filter( ( p ) => ! ( name === 'firefox' && p.includes( 'Failed to load ‘’' ) && p.includes( '/sw.js' ) ) );
		result.ok = result.service === 'controllership' && /Stress to Strategy/.test( result.heading ) && ! result.adminBar && ! result.brokenImages.length && ! unexpected.length && ( name !== 'chromium' || ( result.film.live && result.film.forward > result.film.back && result.conversation === 'plays' ) );
	} catch ( error ) {
		result.ok = false;
		result.error = error.message.slice( 0, 400 );
		await page.screenshot( { path: path.join( out, `public-${ name }.png` ) } ).catch( () => {} );
	}
	result.hosts = [ ...hosts ];
	result.problems = problems;
	result.failedRequests = failedRequests;
	results.push( result );
	console.log( JSON.stringify( result ) );
	await browser.close();
}
writeFileSync( path.join( out, 'public.json' ), JSON.stringify( results, null, '\t' ) );
process.exit( results.every( ( r ) => r.ok ) ? 0 : 1 );
