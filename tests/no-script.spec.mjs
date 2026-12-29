import { test, expect } from 'playwright/test';
import { SITE_URL } from './site.mjs';

test.use( { javaScriptEnabled: false } );
test.skip( !! process.env.PLAYGROUND, 'WordPress Playground itself needs JavaScript' );

test( 'without JavaScript: content, errors, kept values, escaping and confirmation', async ( { page } ) => {
	await page.goto( SITE_URL );
	await expect( page.locator( '.horizon__ahead' ) ).toBeVisible();
	await page.goto( SITE_URL + '?service=controllership#consultation' );
	await expect( page.locator( '#sc_service' ) ).toHaveValue( 'controllership' );
	const attack = `"><img src=x onerror=alert(1)> 100% O'Neil`;
	await page.fill( '#sc_name', attack );
	await page.fill( '#sc_business', '50% Off %s' );
	await page.fill( '#sc_email', 'nope' );
	await page.fill( '#sc_message', '</textarea><script>alert(1)</script> 5% %1$s' );
	await page.click( '.cf-submit' );
	await expect( page.locator( '.cf-status' ) ).toContainText( 'Check the highlighted fields' );
	await expect( page.locator( '#sc_email-error' ) ).toContainText( 'Enter an email address' );
	await expect( page.locator( '#sc_email' ) ).toHaveAttribute( 'aria-invalid', 'true' );
	await expect( page.locator( '#sc_business' ) ).toHaveValue( '50% Off %s' );
	await expect( page.locator( '#sc_name' ) ).toHaveValue( /O'Neil/ );
	expect( await page.locator( '.consultation-form img, .consultation-form script' ).count() ).toBe( 0 );
	await page.fill( '#sc_email', 'test@example.com' );
	await page.fill( '#sc_message', 'Hello' );
	await page.click( '.cf-submit' );
	await expect( page ).toHaveURL( /\?request=received#consultation$/ );
	await expect( page.locator( '.cf-success' ) ).toBeVisible();
	await expect( page.locator( '.cf-form' ) ).toBeHidden();
} );
