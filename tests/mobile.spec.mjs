import { createRequire } from 'node:module';
import { test, expect, expectAtTop } from './site.mjs';

test.use( { mobile: true } );
const axe = createRequire( createRequire( import.meta.url ).resolve( '@axe-core/playwright' ) )( 'axe-core' ).source;
const open = '.wp-block-navigation__responsive-container-open';
const menu = '.wp-block-navigation__responsive-container.is-menu-open';

test( 'menu opens, holds focus, passes the accessibility scan, and closes with Escape', async ( { site, page } ) => {
	await expect( site.locator( '.site-header' ).getByRole( 'link', { name: 'Services' } ) ).toBeHidden();
	await site.locator( open ).tap();
	await expect( site.locator( menu ) ).toBeVisible();
	await expect( site.locator( menu ).getByRole( 'link' ) ).toHaveCount( 4 );
	for ( let i = 0; i < 7; i++ ) {
		await page.keyboard.press( 'Tab' );
		expect( await site.evaluate( ( m ) => !! document.activeElement.closest( m ), menu ) ).toBe( true );
	}
	await site.evaluate( axe );
	expect( await site.evaluate( () => window.axe.run( document, { runOnly: [ 'wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa' ] } ).then( ( r ) => r.violations.map( ( v ) => v.id ) ) ) ).toEqual( [] );
	await page.keyboard.press( 'Escape' );
	await expect( site.locator( menu ) ).toHaveCount( 0 );
	await expect( site.locator( open ) ).toBeFocused();
} );

for ( const [ label, target ] of [ [ 'Services', '#services' ], [ 'Why Us', '#why-us' ], [ 'Contact', '#consultation' ] ] ) {
	test( `menu link closes the menu and goes to ${ label }`, async ( { site } ) => {
		await site.locator( open ).tap();
		await site.locator( menu ).getByRole( 'link', { name: label, exact: true } ).tap();
		await expect( site.locator( menu ) ).toHaveCount( 0 );
		await expectAtTop( site, target );
	} );
}

test( 'menu button opens the form with general consultation selected', async ( { site } ) => {
	await site.locator( open ).tap();
	await site.locator( menu ).getByRole( 'link', { name: 'Get a Free Consultation' } ).tap();
	await expect( site.locator( menu ) ).toHaveCount( 0 );
	await expect( site.locator( '#sc_service' ) ).toHaveValue( 'not-sure' );
	await expect( site.locator( '#sc_service' ) ).toBeInViewport();
} );

test( 'a service link on a phone brings its form field into view', async ( { site } ) => {
	await site.locator( '.service' ).nth( 1 ).getByRole( 'button' ).tap();
	await site.locator( '.service' ).nth( 1 ).getByRole( 'link' ).tap();
	await expect( site.locator( '#sc_service' ) ).toHaveValue( 'controllership' );
	await expect( site.locator( '#sc_service' ) ).toBeInViewport();
} );

test( 'touch targets are at least 44px tall and form text does not trigger zoom', async ( { site } ) => {
	const small = await site.evaluate( () => [ ...document.querySelectorAll( '.wp-block-button__link, .site-header button, .service button, .service__details a, .cf-submit, .cf-field :is(input, select, textarea)' ) ].filter( ( e ) => e.checkVisibility() ).map( ( e ) => ( { text: ( e.textContent || e.id ).trim().slice( 0, 24 ), height: Math.round( e.getBoundingClientRect().height ), font: parseFloat( getComputedStyle( e ).fontSize ) } ) ).filter( ( e ) => e.height < 44 || e.font < 16 ) );
	expect( small ).toEqual( [] );
} );
