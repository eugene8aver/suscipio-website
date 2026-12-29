/* Opens the pages and site editor as an administrator and checks that every block is
   valid, so clients can edit without repair prompts. Starts its own local WordPress. */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve( import.meta.dirname, '..' );
const base = 'http://127.0.0.1:9401';
const server = spawn( process.execPath, [ path.join( root, 'scripts/serve.mjs' ), '9401', '--login' ], { stdio: 'ignore' } );
const stop = ( code ) => { server.kill( 'SIGTERM' ); process.exit( code ); };
setTimeout( () => { console.error( 'timed out' ); stop( 1 ); }, 150_000 ).unref();

const browser = await chromium.launch();
const context = await browser.newContext( { viewport: { width: 1440, height: 900 } } );
/* The login redirect needs cookies, so requests go through the browser context. */
const homepage = () => context.request.get( base, { timeout: 20_000 } ).then( ( r ) => r.text() ).catch( () => '' );
for ( let i = 0; ! ( await homepage() ).includes( '<form class="cf-form"' ); i++ ) {
	if ( i > 60 ) { console.error( 'WordPress did not start' ); stop( 1 ); }
	await new Promise( ( r ) => setTimeout( r, 1000 ) );
}
const page = await context.newPage();
page.setDefaultTimeout( 45_000 );
process.on( 'uncaughtException', ( e ) => { console.error( e.message ); stop( 1 ); } );
let failed = 0;
const report = ( ok, text ) => { console.log( ok ? 'ok  ' : 'FAIL', text ); failed += ok ? 0 : 1; };
await page.goto( base + '/wp-admin/' );
const ids = await page.evaluate( async () => {
	const nonce = window.wpApiSettings?.nonce || ( await fetch( '/wp-admin/admin-ajax.php?action=rest-nonce' ).then( ( r ) => r.text() ) );
	const get = ( path ) => fetch( '/index.php?rest_route=' + path, { headers: { 'X-WP-Nonce': nonce } } ).then( ( r ) => r.json() );
	return ( await get( '/wp/v2/pages' ) ).map( ( p ) => ( { id: p.id, slug: p.slug } ) );
} );
const inspect = () => page.evaluate( () => {
	const flat = ( blocks ) => blocks.flatMap( ( b ) => [ b, ...flat( b.innerBlocks ) ] );
	const all = flat( window.wp.data.select( 'core/block-editor' ).getBlocks() );
	return { count: all.length, names: [ ...new Set( all.map( ( b ) => b.name ) ) ], bad: all.filter( ( b ) => ! b.isValid || [ 'core/missing', 'core/html', 'core/freeform' ].includes( b.name ) ).map( ( b ) => `${ b.name }: ${ ( b.validationIssues || [] ).map( ( v ) => v.args?.slice( 1 ).join( ' ' ) ).join( ' ; ' ).slice( 0, 300 ) }` ) };
} );
for ( const { id, slug } of ids ) {
	await page.goto( `${ base }/wp-admin/post.php?post=${ id }&action=edit` );
	await page.waitForFunction( () => window.wp?.data?.select( 'core/block-editor' )?.getBlocks().length > 0 );
	await page.evaluate( () => window.wp.data.dispatch( 'core/preferences' ).set( 'core/edit-post', 'welcomeGuide', false ) );
	await page.waitForTimeout( 2500 );
	const r = await inspect();
	report( ! r.bad.length, `${ slug }: ${ r.count } blocks, ${ r.names.length } types ${ r.bad.join( ' | ' ) }` );
	if ( slug === 'home' ) {
		const canvas = page.frameLocator( 'iframe[name="editor-canvas"]' );
		report( await canvas.locator( '.consultation-form .cf-submit' ).waitFor( { timeout: 20_000 } ).then( () => true, () => false ), 'home: the form previews inside the editor' );
		report( await canvas.locator( '.hero h1' ).evaluate( ( e ) => getComputedStyle( e ).fontFamily.includes( 'Noto Serif Display' ) ), 'home: the editor uses the website typography' );
		await page.screenshot( { path: path.join( root, 'qa-output/editor-home.png' ) } );
		const saved = await page.evaluate( async () => {
			const { select, dispatch } = window.wp.data;
			const heading = select( 'core/block-editor' ).getBlocksByName( 'core/heading' )[ 0 ];
			await dispatch( 'core/block-editor' ).updateBlockAttributes( heading, { content: 'Edited headline' } );
			await dispatch( 'core/editor' ).savePost();
			return select( 'core/editor' ).didPostSaveRequestSucceed();
		} );
		const live = await homepage();
		report( saved && live.includes( 'Edited headline' ), 'home: an edited headline saves and appears on the website' );
	}
}
for ( const part of [ 'header', 'footer' ] ) {
	await page.goto( `${ base }/wp-admin/site-editor.php?p=%2Fwp_template_part%2Fsuscipio%2F%2F${ part }&canvas=edit` );
	await page.waitForFunction( () => window.wp?.data?.select( 'core/block-editor' )?.getBlocks().length > 0 );
	await page.waitForTimeout( 2500 );
	const r = await inspect();
	report( ! r.bad.length && r.count > 1, `${ part } in the site editor: ${ r.count } blocks (${ r.names.join( ', ' ) }) ${ r.bad.join( ' | ' ) }` );
}
await page.goto( `${ base }/wp-admin/options-general.php?page=suscipio-form` );
report( await page.locator( '#suscipio-recipient' ).isVisible(), 'the Consultation Form settings page opens' );
await page.goto( `${ base }/wp-admin/tools.php?page=suscipio-setup` );
await page.getByRole( 'button', { name: 'Add starter content' } ).click();
report( await page.getByText( 'Starter content is in place.' ).waitFor( { timeout: 20_000 } ).then( () => true, () => false ), 'the setup page runs' );
await browser.close();
console.log( failed ? `${ failed } failed` : 'all passed' );
stop( failed ? 1 : 0 );
