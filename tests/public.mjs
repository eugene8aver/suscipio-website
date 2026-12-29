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
		await page.waitForTimeout( 1600 );
		await page.screenshot( { path: path.join( out, `public-${ name }.png` ) } );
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
		result.ok = result.service === 'controllership' && /Stress to Strategy/.test( result.heading ) && ! result.adminBar && ! result.brokenImages.length && ! unexpected.length;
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
