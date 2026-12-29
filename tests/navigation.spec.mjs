import { test, expect, expectAtTop, fill } from './site.mjs';

test( 'homepage shows every section in order, with one main heading', async ( { site } ) => {
	await expect( site.locator( 'h1' ) ).toHaveCount( 1 );
	await expect( site.locator( 'h1' ) ).toHaveText( 'From Stress to Strategy: Expert Financial Guidance for Your Local Business' );
	const headings = await site.locator( '.site-main h2' ).allTextContents();
	expect( headings.map( ( h ) => h.replace( /\s+/g, ' ' ).trim() ) ).toEqual( [
		'Proudly Supporting Local Businesses',
		'Custom-Tailored Strategies',
		'Proactive Financial Leadership',
		'Financial Help That Fits a Local Business',
		expect.stringMatching( /^Most Accountants Look Backward\. ?We Look Ahead\.$/ ),
		expect.stringMatching( /^You Run the Business\. ?We Run the Numbers\.$/ ),
		expect.stringMatching( /^Let.s Get Your Finances on Track$/ ),
	] );
	const levels = await site.locator( 'h1,h2,h3,h4' ).evaluateAll( ( all ) => all.filter( ( h ) => h.checkVisibility() ).map( ( h ) => +h.tagName[ 1 ] ) );
	levels.reduce( ( previous, level ) => { expect( level - previous ).toBeLessThanOrEqual( 1 ); return level; }, 0 );
} );

for ( const [ label, target ] of [ [ 'Services', '#services' ], [ 'Why Us', '#why-us' ], [ 'Contact', '#consultation' ] ] ) {
	test( `header and footer link: ${ label }`, async ( { site, home } ) => {
		for ( const area of [ '.site-header', '.site-footer' ] ) {
			await site.goto( home );
			await site.locator( area ).getByRole( 'link', { name: label, exact: true } ).click();
			await expectAtTop( site, target );
		}
	} );
}

test( 'header button opens the form with general consultation selected', async ( { site } ) => {
	await site.locator( '.site-header' ).getByRole( 'link', { name: 'Get a Free Consultation' } ).click();
	await expectAtTop( site, '#consultation' );
	await expect( site.locator( '#sc_service' ) ).toHaveValue( 'not-sure' );
} );

test( 'header button shows the whole consultation section on common desktop windows', async ( { site, page, home } ) => {
	for ( const [ width, height ] of [ [ 1280, 720 ], [ 1366, 650 ], [ 1440, 780 ], [ 1440, 900 ], [ 1920, 950 ] ] ) {
		await page.setViewportSize( { width, height } );
		await site.goto( home );
		await site.locator( '.site-header' ).getByRole( 'link', { name: 'Get a Free Consultation' } ).click();
		const gap = () => site.evaluate( () => Math.abs( document.querySelector( '.consultation' ).getBoundingClientRect().top - document.querySelector( '.site-header' ).getBoundingClientRect().bottom ) );
		await expect.poll( gap, { message: `${ width }x${ height }: starts right under the header` } ).toBeLessThanOrEqual( 2 );
		const seen = await site.evaluate( () => {
			const box = ( selector ) => document.querySelector( selector ).getBoundingClientRect();
			return {
				spare: innerHeight - box( '.consultation' ).bottom,
				lowest: innerHeight - Math.max( ...[ '.cf-submit', '.cf-privacy', '.cf-demo', '.steps' ].map( ( s ) => box( s ).bottom ) ),
				shortestField: Math.min( ...[ ...document.querySelectorAll( '.cf-field :is(input, select, textarea), .cf-submit' ) ].map( ( e ) => e.offsetHeight ) ),
			};
		} );
		expect( seen.spare, `${ width }x${ height }: the section ends inside the window` ).toBeGreaterThanOrEqual( -1 );
		expect( seen.lowest, `${ width }x${ height }: nothing is cut off` ).toBeGreaterThan( 0 );
		expect( seen.shortestField, `${ width }x${ height }: comfortable targets` ).toBeGreaterThanOrEqual( 44 );
	}
	await page.setViewportSize( { width: 1440, height: 900 } );
} );

for ( const [ label, target ] of [ [ 'Schedule a Call', '#consultation' ], [ 'View Our Services', '#services' ], [ 'Talk to Us', '#consultation' ], [ 'See how we can help', '#services|#consultation' ] ] ) {
	test( `call to action: ${ label }`, async ( { site } ) => {
		const link = site.locator( '.site-main' ).getByRole( 'link', { name: label, exact: true } );
		await expect( link ).toHaveCount( 1 );
		const hash = '#' + ( await link.getAttribute( 'href' ) ).split( '#' )[ 1 ];
		expect( target.split( '|' ) ).toContain( hash );
		await link.click();
		await expectAtTop( site, hash );
	} );
}

for ( const [ service, value ] of [ [ 'Fractional CFO', 'fractional-cfo' ], [ 'Controllership', 'controllership' ], [ 'ERP Implementation', 'erp-implementation' ], [ 'Process Improvement', 'process-improvement' ] ] ) {
	test( `service link preselects ${ service }`, async ( { site } ) => {
		const row = site.locator( '.service', { has: site.getByRole( 'heading', { name: service, exact: true } ) } );
		await row.getByRole( 'button', { name: service } ).click();
		await row.getByRole( 'link' ).click();
		await expectAtTop( site, '#consultation' );
		await expect( site.locator( '#sc_service' ) ).toHaveValue( value );
		await expect( site.locator( '#sc_service option:checked' ) ).toHaveText( service );
		await expect( site.locator( '#sc_service' ) ).toBeFocused();
	} );
}

test( 'a service link also works from another page, without the click handler', async ( { site, home } ) => {
	await site.goto( `${ home }?service=erp-implementation#consultation` );
	await expect( site.locator( '#sc_service' ) ).toHaveValue( 'erp-implementation' );
	await site.goto( `${ home }?service=%22%3E%3Cscript%3Ex%3C/script%3E#consultation` );
	await expect( site.locator( '#sc_service' ) ).toHaveValue( '' );
} );

test( 'privacy page opens from the footer and form, is marked as a draft, and the logo returns home', async ( { site, home } ) => {
	await site.locator( '.cf-privacy a' ).click();
	await expect( site.locator( 'h1' ) ).toHaveText( 'Privacy Policy' );
	await site.goto( home );
	await site.locator( '.site-footer' ).getByRole( 'link', { name: 'Privacy Policy' } ).click();
	await expect( site.locator( 'h1' ) ).toHaveText( 'Privacy Policy' );
	await expect( site.locator( '.notice' ) ).toContainText( 'Draft for review.' );
	expect( await site.locator( 'mark' ).count() ).toBeGreaterThan( 3 );
	await site.locator( '.site-header' ).getByRole( 'link', { name: 'Contact', exact: true } ).click();
	await site.waitForURL( /#consultation$/ );
	await expectAtTop( site, '#consultation' );
	await site.goto( home + 'privacy-policy/' );
	await site.locator( '.site-header__logo a' ).click();
	await expect( site.locator( 'h1' ) ).toContainText( 'From Stress to Strategy' );
} );

test( 'unknown addresses show a helpful page', async ( { site, home } ) => {
	const response = await site.goto( home + 'no-such-page/' );
	expect( response.status() ).toBe( 404 );
	await site.getByRole( 'link', { name: 'Go to the homepage' } ).click();
	await expect( site.locator( 'h1' ) ).toContainText( 'From Stress to Strategy' );
} );

test( 'keyboard: skip link, visible focus, and a complete submission without a mouse', async ( { site, page } ) => {
	await site.locator( 'body' ).evaluate( () => { document.activeElement?.blur(); window.focus(); } );
	await page.keyboard.press( 'Tab' );
	const first = await site.evaluate( () => document.activeElement.className );
	expect( first ).toContain( 'skip-link' );
	await page.keyboard.press( 'Tab' );
	const seen = [];
	for ( let i = 0; i < 16; i++ ) {
		seen.push( await site.evaluate( async () => {
			await new Promise( ( done ) => requestAnimationFrame( () => requestAnimationFrame( done ) ) );
			const el = document.activeElement;
			await Promise.all( el.getAnimations().map( ( a ) => a.finished.catch( () => {} ) ) );
			const css = getComputedStyle( el );
			const box = el.getBoundingClientRect();
			const hit = document.elementFromPoint( box.left + box.width / 2, box.top + box.height / 2 );
			return { text: ( el.textContent || el.getAttribute( 'aria-label' ) || el.id || el.tagName ).trim().slice( 0, 40 ), ring: ( css.outlineStyle !== 'none' && parseFloat( css.outlineWidth ) >= 2 && css.outlineColor !== 'rgba(0, 0, 0, 0)' ) || /0px 0px 0px 3px/.test( css.boxShadow ), uncovered: !! hit && ( el === hit || el.contains( hit ) || hit.contains( el ) ) };
		} ) );
		await page.keyboard.press( 'Tab' );
	}
	expect( seen.filter( ( s ) => ! s.ring ), 'every link shows a focus ring' ).toEqual( [] );
	expect( seen.filter( ( s ) => ! s.uncovered ), 'focus is never hidden behind the header' ).toEqual( [] );
	await site.focus( '#sc_name' );
	await page.keyboard.type( 'Test Person' );
	await page.keyboard.press( 'Tab' );
	await page.keyboard.type( 'Test Bakery' );
	await page.keyboard.press( 'Tab' );
	await page.keyboard.type( 'test@example.com' );
	await page.keyboard.press( 'Tab' );
	await page.keyboard.type( 'Contr' );
	await page.keyboard.press( 'Tab' );
	await page.keyboard.type( 'Hello' );
	await page.keyboard.press( 'Tab' );
	await expect( site.locator( '.cf-submit' ) ).toBeFocused();
	await expect( site.locator( '#sc_service' ) ).toHaveValue( 'controllership' );
	await page.keyboard.press( 'Enter' );
	await expect( site.locator( '.cf-success' ) ).toBeVisible();
	await expect( site.locator( '.cf-success' ) ).toBeFocused();
} );

test( 'no console errors, exceptions or failed requests from the website', async ( { site, home, shared } ) => {
	await fill( site );
	/* ERR_ABORTED means the test itself moved to another page while something was loading. */
	const own = shared.problems.filter( ( p ) => p.text !== 'net::ERR_ABORTED' ).filter( ( p ) => ! p.url || p.url.startsWith( home ) ).filter( ( p ) => ! p.url.includes( 'no-such-page' ) );
	test.info().annotations.push( { type: 'playground', description: JSON.stringify( shared.problems.filter( ( p ) => ! own.includes( p ) ) ) } );
	expect( own ).toEqual( [] );
} );
