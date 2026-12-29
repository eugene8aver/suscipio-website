/* Core Web Vitals of the WordPress pages, measured in Chromium with a slow phone profile
   (4x CPU slowdown, 1.6 Mbit/s, 150 ms) and an unthrottled desktop. Three runs, median. */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const base = process.env.SITE_URL || 'http://127.0.0.1:9400/';
const out = path.resolve( import.meta.dirname, '../qa-output' );
mkdirSync( out, { recursive: true } );
const median = ( list ) => list.toSorted( ( a, b ) => a - b )[ Math.floor( list.length / 2 ) ];
const profiles = {
	phone: { context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, cpu: 4, network: { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8, offline: false } },
	desktop: { context: { viewport: { width: 1440, height: 900 } }, cpu: 1 },
};
const browser = await chromium.launch();
const report = {};
await ( await browser.newPage() ).goto( base ); // Warm the server once.
for ( const [ name, profile ] of Object.entries( profiles ) ) {
	const runs = [];
	for ( let i = 0; i < 3; i++ ) {
		const context = await browser.newContext( profile.context );
		const page = await context.newPage();
		const cdp = await context.newCDPSession( page );
		await cdp.send( 'Network.enable' );
		if ( profile.network ) await cdp.send( 'Network.emulateNetworkConditions', profile.network );
		await cdp.send( 'Emulation.setCPUThrottlingRate', { rate: profile.cpu } );
		let bytes = 0;
		cdp.on( 'Network.loadingFinished', ( e ) => { bytes += e.encodedDataLength; } );
		await page.addInitScript( () => {
			window.vitals = { lcp: 0, cls: 0, inp: 0 };
			new PerformanceObserver( ( l ) => l.getEntries().forEach( ( e ) => { window.vitals.lcp = e.startTime; window.vitals.element = e.element?.tagName + ' ' + ( e.url || e.element?.className || '' ).split( '/' ).pop(); } ) ).observe( { type: 'largest-contentful-paint', buffered: true } );
			new PerformanceObserver( ( l ) => l.getEntries().forEach( ( e ) => { if ( ! e.hadRecentInput ) window.vitals.cls += e.value; } ) ).observe( { type: 'layout-shift', buffered: true } );
			new PerformanceObserver( ( l ) => l.getEntries().forEach( ( e ) => { if ( e.interactionId ) window.vitals.inp = Math.max( window.vitals.inp, e.duration ); } ) ).observe( { type: 'event', buffered: true, durationThreshold: 16 } );
		} );
		await page.goto( base, { waitUntil: 'load', timeout: 60_000 } );
		await page.waitForTimeout( 1200 );
		const first = await page.evaluate( () => ( { ...window.vitals, ttfb: performance.getEntriesByType( 'navigation' )[ 0 ].responseStart, requests: performance.getEntriesByType( 'resource' ).length + 1 } ) );
		first.bytes = bytes;
		const height = await page.evaluate( () => document.documentElement.scrollHeight );
		for ( let y = 0; y < height; y += 700 ) { await page.mouse.wheel( 0, 700 ); await page.waitForTimeout( 60 ); }
		if ( name === 'phone' ) {
			await page.locator( '.wp-block-navigation__responsive-container-open' ).click();
			await page.waitForTimeout( 250 );
			await page.keyboard.press( 'Escape' );
		}
		await page.locator( '.cf-submit' ).click();
		await page.locator( '#sc_name' ).pressSequentially( 'Test' );
		await page.waitForTimeout( 400 );
		runs.push( { ...first, ...( await page.evaluate( () => ( { cls: window.vitals.cls, inp: window.vitals.inp } ) ) ) } );
		await context.close();
	}
	const m = ( key ) => median( runs.map( ( r ) => r[ key ] ) );
	report[ name ] = { lcp: Math.round( m( 'lcp' ) ), lcpAfterFirstByte: Math.round( median( runs.map( ( r ) => r.lcp - r.ttfb ) ) ), ttfb: Math.round( m( 'ttfb' ) ), cls: +m( 'cls' ).toFixed( 4 ), inp: m( 'inp' ), kilobytesBeforeScrolling: Math.round( m( 'bytes' ) / 1024 ), requests: m( 'requests' ), lcpElement: runs[ 0 ].element };
}
await browser.close();
writeFileSync( path.join( out, 'performance.json' ), JSON.stringify( report, null, '\t' ) );
console.log( JSON.stringify( report, null, 2 ) );
const bad = Object.entries( report ).filter( ( [ , r ] ) => r.lcp > 2500 || r.cls > 0.1 || r.inp > 200 );
process.exitCode = bad.length ? 1 : 0;
bad.forEach( ( [ name ] ) => console.log( `${ name } misses a target (LCP 2500 ms, CLS 0.1, INP 200 ms)` ) );
