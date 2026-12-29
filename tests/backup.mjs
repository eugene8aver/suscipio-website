/* Opens the backup link on WordPress.org and waits for the homepage. */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { findSite, SITE_URL } from './site.mjs';

const out = path.resolve( import.meta.dirname, '../qa-output' );
mkdirSync( out, { recursive: true } );
const browser = await chromium.launch();
const page = await browser.newPage( { viewport: { width: 1440, height: 900 } } );
await page.route( '**/client/index.js', ( route ) => route.abort() );
await page.goto( SITE_URL );
const link = await page.locator( '#alternative' ).getAttribute( 'href' );
await page.unroute( '**/client/index.js' );
const started = Date.now();
await page.goto( link, { timeout: 60_000 } );
const site = await findSite( page, 120_000 );
console.log( `backup opened in ${ ( ( Date.now() - started ) / 1000 ).toFixed( 1 ) } s:`, await site.locator( 'h1' ).textContent() );
await page.waitForTimeout( 1500 );
await page.screenshot( { path: path.join( out, 'backup.png' ) } );
await browser.close();
