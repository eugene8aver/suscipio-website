import { test, expect, fill } from './site.mjs';

const post = ( site, change = {}, nonce = true ) => site.evaluate( async ( [ change, nonce ] ) => {
	const data = new FormData( document.querySelector( '.cf-form' ) );
	const all = { sc_name: 'Test', sc_business: 'Test', sc_email: 'test@example.com', sc_service: 'controllership', sc_message: 'Hi', ...change };
	Object.entries( all ).forEach( ( [ k, v ] ) => data.set( k, v ) );
	if ( ! nonce ) data.set( 'suscipio_consultation', 'wrong' );
	const r = await fetch( location.href.split( '#' )[ 0 ], { method: 'POST', body: data, headers: { 'X-Requested-With': 'fetch' } } );
	return { status: r.status, body: await r.json() };
}, [ change, nonce ] );

test( 'the form says it is a demonstration', async ( { site } ) => {
	await expect( site.locator( '.cf-demo' ) ).toHaveText( 'Demonstration form. Try it freely: nothing you enter is sent or saved.' );
	await expect( site.locator( '.consultation-form' ) ).toHaveAttribute( 'data-mode', 'demo' );
} );

test( 'empty form: every field is explained, linked to its error, and the first is focused', async ( { site } ) => {
	await site.click( '.cf-submit' );
	for ( const [ id, text ] of [ [ 'sc_name', 'Enter your name.' ], [ 'sc_business', 'Enter your business name.' ], [ 'sc_email', 'Enter your email address.' ], [ 'sc_service', 'Select a service, or choose “Not Sure”.' ], [ 'sc_message', 'Tell us briefly what you need help with.' ] ] ) {
		await expect( site.locator( `#${ id }-error` ) ).toHaveText( text );
		await expect( site.locator( `#${ id }` ) ).toHaveAttribute( 'aria-invalid', 'true' );
		await expect( site.locator( `#${ id }` ) ).toHaveAttribute( 'aria-describedby', `${ id }-error` );
	}
	await expect( site.locator( '.cf-live[role=alert]' ) ).toHaveText( '5 fields need your attention.' );
	await expect( site.locator( '#sc_name' ) ).toBeFocused();
	await expect( site.locator( '.cf-live' ) ).toBeInViewport();
} );

test( 'a wrong email address is caught and clears once corrected', async ( { site } ) => {
	await fill( site, { sc_email: 'not-an-email' } );
	await site.click( '.cf-submit' );
	await expect( site.locator( '#sc_email-error' ) ).toHaveText( 'Enter an email address like you@yourbusiness.com.' );
	await expect( site.locator( '#sc_email' ) ).toBeFocused();
	await site.fill( '#sc_email', 'test@example.com' );
	await expect( site.locator( '#sc_email-error' ) ).toBeHidden();
	await expect( site.locator( '#sc_email' ) ).not.toHaveAttribute( 'aria-invalid', 'true' );
} );

test( 'demonstration submission confirms, without claiming anything was sent', async ( { site } ) => {
	await fill( site );
	await site.click( '.cf-submit' );
	const done = site.locator( '.cf-success' );
	await expect( done ).toBeVisible();
	await expect( done ).toContainText( 'Nothing was sent or saved.' );
	await expect( done ).toBeInViewport();
	await expect( site.locator( '.cf-form' ) ).toBeHidden();
	const contrast = await site.locator( '.cf-success__body' ).evaluate( ( el ) => getComputedStyle( el ).color );
	expect( contrast ).toBe( 'rgb(42, 53, 71)' );
	await site.getByRole( 'button', { name: 'Fill in the form again' } ).click();
	await expect( site.locator( '#sc_name' ) ).toBeFocused();
	await expect( site.locator( '#sc_name' ) ).toHaveValue( '' );
} );

test( 'the button shows progress and ignores a second press', async ( { site } ) => {
	await site.evaluate( () => {
		const real = window.fetch;
		window.calls = 0;
		window.fetch = ( ...a ) => { window.calls++; return new Promise( ( r ) => setTimeout( () => r( real( ...a ) ), 900 ) ); };
	} );
	await fill( site );
	await site.click( '.cf-submit' );
	await expect( site.locator( '.cf-submit' ) ).toHaveText( 'Sending your request' );
	await expect( site.locator( '.cf-submit' ) ).toHaveAttribute( 'aria-disabled', 'true' );
	await site.locator( '.cf-submit' ).dispatchEvent( 'click' );
	await expect( site.locator( '.cf-success' ) ).toBeVisible();
	expect( await site.evaluate( () => window.calls ) ).toBe( 1 );
} );

test( 'a lost connection is explained and nothing typed is lost', async ( { site } ) => {
	await site.evaluate( () => { window.fetch = () => Promise.reject( new TypeError( 'offline' ) ); } );
	await fill( site );
	await site.click( '.cf-submit' );
	await expect( site.locator( '.cf-live' ) ).toHaveText( 'Your request was not sent. Check your connection and try again.' );
	await expect( site.locator( '#sc_message' ) ).toHaveValue( 'A test message.' );
	await expect( site.locator( '.cf-submit' ) ).toHaveText( 'Request My Consultation' );
} );

test( 'server checks: accepts valid data, refuses bad data, bad tokens and bots', async ( { site, shared } ) => {
	const before = shared.problems.length;
	expect( await post( site ) ).toMatchObject( { status: 200, body: { ok: true, mode: 'demo' } } );
	const bad = await post( site, { sc_name: '   ', sc_email: 'nope', sc_service: 'made-up', sc_message: '' } );
	expect( bad.status ).toBe( 422 );
	expect( Object.keys( bad.body.errors ).sort() ).toEqual( [ 'sc_email', 'sc_message', 'sc_name', 'sc_service' ] );
	expect( bad.body.values ).toBeUndefined();
	expect( ( await post( site, { sc_message: 'x'.repeat( 5001 ) } ) ).body.errors ).toHaveProperty( 'sc_message' );
	expect( ( await post( site, { sc_email: 'a@example.com\r\nBcc: b@example.com' } ) ).status ).toBe( 422 );
	expect( ( await post( site, {}, false ) ).status ).toBe( 403 );
	expect( ( await post( site, { sc_website: 'https://spam.example' } ) ).status ).toBe( 400 );
	await site.waitForTimeout( 200 );
	shared.problems.splice( before ); // These refusals are expected.
} );
