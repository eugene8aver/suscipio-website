/* The launch page itself: loading, failure and small screens. */
import { createRequire } from 'node:module';
import { test, expect } from 'playwright/test';
import { SITE_URL } from './site.mjs';

test.skip( ! process.env.PLAYGROUND, 'Only the public preview has a launch page' );
const axe = createRequire( createRequire( import.meta.url ).resolve( '@axe-core/playwright' ) )( 'axe-core' ).source;
const violations = async ( page ) => {
	await page.evaluate( axe );
	return page.evaluate( () => window.axe.run( document.getElementById( 'launch' ) ).then( ( r ) => r.violations.map( ( v ) => v.id ) ) );
};

test( 'loading: says what is happening, stays out of search results, fits a small phone', async ( { page } ) => {
	await page.setViewportSize( { width: 320, height: 568 } );
	await page.route( '**/client/index.js', () => {} ); // Hold the page in its loading state.
	await page.goto( SITE_URL );
	await expect( page.locator( 'h1' ) ).toHaveText( 'Opening your website preview' );
	await expect( page.locator( '#step' ) ).toHaveText( 'Downloading WordPress' );
	await expect( page.locator( 'meta[name=robots]' ) ).toHaveAttribute( 'content', /noindex/ );
	await expect( page.locator( '#help' ) ).toBeHidden();
	expect( await page.evaluate( () => document.documentElement.scrollWidth - innerWidth ) ).toBeLessThanOrEqual( 0 );
	expect( await violations( page ) ).toEqual( [] );
} );

test( 'failure: explains, offers another try and the backup', async ( { page } ) => {
	await page.route( '**/blueprint.json', ( route ) => route.fulfill( { status: 503 } ) );
	await page.goto( SITE_URL );
	await expect( page.locator( 'h1' ) ).toHaveText( 'The preview did not open' );
	await expect( page.getByRole( 'button', { name: 'Try again' } ) ).toBeVisible();
	const backup = new URL( await page.getByRole( 'link', { name: 'Open the backup preview' } ).getAttribute( 'href' ) );
	expect( backup.host ).toBe( 'playground.wordpress.net' );
	expect( backup.searchParams.get( 'blueprint-url' ) ).toBe( new URL( 'blueprint.json', SITE_URL ).href );
	expect( backup.searchParams.get( 'login' ), 'opens as a visitor, not an administrator' ).toBe( 'no' );
	expect( await violations( page ) ).toEqual( [] );
} );

test( 'unsupported browser: says what to do', async ( { page } ) => {
	await page.addInitScript( () => { delete Navigator.prototype.serviceWorker; } );
	await page.goto( SITE_URL );
	await expect( page.locator( 'h1' ) ).toHaveText( 'This browser cannot open the preview' );
} );
