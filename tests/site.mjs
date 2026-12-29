/* Shared fixtures. One browser page is opened per test file and reused, because a
   Playground boot is expensive. `site` is the frame that holds WordPress: the page
   itself on a normal server, or the nested frame inside the Playground launcher. */
import { test as base, expect } from 'playwright/test';

export const SITE_URL = process.env.SITE_URL || 'http://127.0.0.1:9400/';
export { expect };

export const findSite = async ( page, timeout = 150_000 ) => {
	const end = Date.now() + timeout;
	while ( Date.now() < end ) {
		for ( const frame of page.frames() ) {
			if ( await frame.locator( '.cf-submit' ).count().catch( () => 0 ) ) {
				return frame;
			}
		}
		await page.waitForTimeout( 250 );
	}
	throw new Error( `WordPress did not appear at ${ SITE_URL }` );
};

export const test = base.extend( {
	mobile: [ false, { option: true, scope: 'worker' } ],
	shared: [ async ( { browser, mobile }, use ) => {
		const context = await browser.newContext( {
			reducedMotion: 'reduce',
			...( mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } } ),
		} );
		const page = await context.newPage();
		const problems = [];
		const note = ( kind, text, url = '' ) => problems.push( { kind, text: text.slice( 0, 300 ), url } );
		page.on( 'console', ( m ) => [ 'error', 'warning' ].includes( m.type() ) && note( m.type(), m.text(), m.location().url ) );
		page.on( 'pageerror', ( e ) => note( 'exception', e.message ) );
		page.on( 'requestfailed', ( r ) => note( 'request failed', r.failure()?.errorText || '', r.url() ) );
		page.on( 'response', ( r ) => r.status() >= 400 && note( 'http', String( r.status() ), r.url() ) );
		await page.goto( SITE_URL, { waitUntil: 'load', timeout: 90_000 } );
		const site = await findSite( page );
		const home = await site.evaluate( () => document.querySelector( '.site-header__logo a' ).href );
		await use( { page, site, home, problems } );
		await context.close();
	}, { scope: 'worker', timeout: 240_000 } ],
	page: async ( { shared }, use ) => use( shared.page ),
	home: async ( { shared }, use ) => use( shared.home ),
	/* Every test starts on a fresh homepage. */
	site: async ( { shared }, use ) => {
		await shared.site.goto( shared.home, { waitUntil: 'load' } );
		await shared.site.evaluate( () => document.fonts.ready.then( () => true ) );
		await use( shared.site );
	},
} );

export const fill = async ( site, values = {} ) => {
	const v = { sc_name: 'Test Person', sc_business: 'Test Bakery', sc_email: 'test@example.com', sc_message: 'A test message.', ...values };
	for ( const [ id, value ] of Object.entries( v ) ) {
		await site.fill( `#${ id }`, value );
	}
	await site.selectOption( '#sc_service', values.sc_service || 'controllership' );
};

/* The target's top edge should sit just below the sticky header. */
export const expectAtTop = async ( site, selector ) => {
	await expect.poll( () => site.evaluate( ( s ) => {
		const header = document.querySelector( '.site-header' ).getBoundingClientRect().bottom;
		const top = document.querySelector( s ).getBoundingClientRect().top;
		const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
		return ( top >= header - 40 && top <= header + 140 ) || ( atEnd && top < window.innerHeight * 0.75 );
	}, selector ), { message: `${ selector } should be in view below the header` } ).toBe( true );
};
