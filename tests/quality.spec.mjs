import { createRequire } from 'node:module';
import { test, expect } from './site.mjs';

const axe = createRequire( createRequire( import.meta.url ).resolve( '@axe-core/playwright' ) )( 'axe-core' ).source;
const scan = async ( site, where ) => {
	await site.evaluate( axe );
	const found = await site.evaluate( () => window.axe.run( document, { runOnly: [ 'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice' ] } ).then( ( r ) => ( { checks: r.passes.length, unsure: r.incomplete.map( ( v ) => `${ v.id } (${ v.nodes.length })` ), violations: r.violations.map( ( v ) => `${ v.id }: ${ v.nodes.map( ( n ) => n.target.join( ' ' ) ).slice( 0, 4 ).join( ', ' ) }` ) } ) ) );
	test.info().annotations.push( { type: 'axe', description: `${ where }: ${ found.checks } rules passed; needs a person: ${ found.unsure.join( ', ' ) || 'none' }` } );
	expect( found.violations, where ).toEqual( [] );
};

for ( const width of [ 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 ] ) {
	test( `layout at ${ width }px: nothing overflows, clips or overlaps the edge`, async ( { site, page, home } ) => {
		await page.setViewportSize( { width, height: width < 700 ? 844 : 900 } );
		for ( const path of [ '', 'privacy-policy/' ] ) {
			await site.goto( home + path );
			await site.evaluate( () => document.fonts.ready.then( () => true ) );
			const result = await site.evaluate( () => {
				const view = document.documentElement.clientWidth;
				const shown = ( e ) => e.checkVisibility( { checkOpacity: true } ) && ! e.closest( '.cf-trap, .screen-reader-text' );
				const name = ( e ) => `${ e.tagName }.${ e.className } ${ e.textContent.trim().slice( 0, 30 ) }`;
				const text = [ ...document.querySelectorAll( 'h1,h2,h3,p,li,a,label,button' ) ].filter( shown );
				return {
					scroll: document.documentElement.scrollWidth - view,
					outside: text.filter( ( e ) => { const b = e.getBoundingClientRect(); return b.width && ( b.right > view + 1 || b.left < -1 ); } ).map( name ),
					/* The words themselves, so a larger tap area around a button does not count. */
					clipped: text.filter( ( e ) => { if ( getComputedStyle( e ).display === 'inline' ) return false; const words = document.createRange(); words.selectNodeContents( e ); const [ a, b, css ] = [ words.getBoundingClientRect(), e.getBoundingClientRect(), getComputedStyle( e ) ]; return a.width && ( a.right > b.right - parseFloat( css.paddingRight ) + 2 || a.left < b.left + parseFloat( css.paddingLeft ) - 2 ); } ).map( name ),
					small: [ ...document.querySelectorAll( 'a, button, select, input' ) ].filter( shown ).filter( ( e ) => { const b = e.getBoundingClientRect(); return getComputedStyle( e ).display !== 'inline' && b.height < 24; } ).map( name ),
				};
			} );
			expect( result, path || 'homepage' ).toEqual( { scroll: 0, outside: [], clipped: [], small: [] } );
		}
		await page.setViewportSize( { width: 1440, height: 900 } );
	} );
}

test( 'service names keep some room inside closed panels', async ( { site, page, home } ) => {
	for ( const width of [ 1100, 1280, 1440, 1920, 2560 ] ) {
		await page.setViewportSize( { width, height: 900 } );
		await site.goto( home );
		await site.evaluate( () => document.fonts.ready.then( () => true ) );
		await page.waitForTimeout( 200 );
		const spare = await site.evaluate( () => Math.min( ...[ ...document.querySelectorAll( '.service:not(.is-open) .service__name' ) ].map( ( name ) => {
			const longest = document.createElement( 'span' );
			longest.style.cssText = 'position:absolute;visibility:hidden;width:min-content';
			longest.textContent = name.textContent;
			name.append( longest );
			const room = 1 - longest.offsetWidth / name.clientWidth;
			longest.remove();
			return room;
		} ) ) );
		expect( spare, `${ width }px` ).toBeGreaterThan( 0.03 );
	}
	await page.setViewportSize( { width: 1440, height: 900 } );
} );

test( 'every image loads, has alt text and keeps its proportions', async ( { site } ) => {
	const images = await site.evaluate( async () => {
		const all = [ ...document.images ];
		for ( const image of all ) { image.loading = 'eager'; image.scrollIntoView(); await image.decode().catch( () => {} ); }
		return all.map( ( i ) => ( { src: i.currentSrc.split( '/' ).pop(), ok: i.complete && i.naturalWidth > 0, alt: i.getAttribute( 'alt' ), fit: getComputedStyle( i ).objectFit, skew: Math.abs( ( i.getBoundingClientRect().width / i.getBoundingClientRect().height ) / ( i.naturalWidth / i.naturalHeight ) - 1 ) } ) );
	} );
	expect( images.length ).toBeGreaterThanOrEqual( 6 );
	expect( images.filter( ( i ) => /potter|vat|studio/.test( i.src ) && i.alt.length > 20 ).length, 'photographs are described' ).toBe( 3 );
	expect( images.filter( ( i ) => /team-reviewing|advisor-client/.test( i.src ) ), 'retired photographs' ).toEqual( [] );
	for ( const image of images ) {
		expect( image.ok, image.src ).toBe( true );
		expect( image.alt, image.src ).not.toBeNull(); // Empty marks a decorative picture.
		expect( image.fit === 'cover' || image.skew < 0.02, `${ image.src } is not stretched` ).toBe( true );
	}
} );

test( 'accessibility scan: homepage, form errors, confirmation, privacy and 404', async ( { site, home } ) => {
	await scan( site, 'homepage' );
	await site.click( '.cf-submit' );
	await scan( site, 'form errors' );
	await site.goto( `${ home }?request=received#consultation` );
	await expect( site.locator( '.cf-success' ) ).toBeVisible();
	await scan( site, 'confirmation' );
	await site.goto( home + 'privacy-policy/' );
	await scan( site, 'privacy' );
	await site.goto( home + 'no-such-page/' );
	await scan( site, '404' );
} );

test( 'reduced motion: every drawing is complete without animation', async ( { site } ) => {
	expect( await site.evaluate( () => [ ...document.querySelectorAll( '.drawing .stroke' ) ].filter( ( s ) => parseFloat( getComputedStyle( s ).strokeDashoffset ) !== 0 ).length ), 'drawn before it is scrolled to' ).toBe( 0 );
	expect( await site.evaluate( () => getComputedStyle( document.documentElement ).scrollBehavior ) ).toBe( 'auto' );
	await expect.poll( () => site.evaluate( () => document.getAnimations().filter( ( a ) => a.playState === 'running' ).length ) ).toBe( 0 );
} );

test( 'metadata: title, description, sharing image, icon, structured data and noindex', async ( { site, home } ) => {
	const read = () => site.evaluate( () => {
		const get = ( q, a = 'content' ) => document.querySelector( q )?.getAttribute( a ) || null;
		return { title: document.title, lang: document.documentElement.lang, description: get( 'meta[name=description]' ), robots: get( 'meta[name=robots]' ), canonical: get( 'link[rel=canonical]', 'href' ), ogTitle: get( 'meta[property="og:title"]' ), ogImage: get( 'meta[property="og:image"]' ), card: get( 'meta[name="twitter:card"]' ), icon: get( 'link[rel=icon]', 'href' ), touch: get( 'link[rel=apple-touch-icon]', 'href' ), data: document.querySelector( 'script[type="application/ld+json"]' )?.textContent || null };
	} );
	const page = await read();
	expect( page.title ).toBe( 'Suscipio Consulting Inc. | Financial leadership for local business owners' );
	expect( page.lang ).toBe( 'en-US' );
	expect( page.description.length ).toBeGreaterThan( 70 );
	expect( page.description.length ).toBeLessThanOrEqual( 160 );
	expect( page.robots ).toContain( 'noindex' );
	expect( page.canonical ).toBe( home );
	expect( page.card ).toBe( 'summary_large_image' );
	for ( const url of [ page.ogImage, page.icon, page.touch ] ) {
		expect( await site.evaluate( ( u ) => fetch( u ).then( ( r ) => r.status ), url ), url ).toBe( 200 );
	}
	const data = JSON.parse( page.data );
	expect( data[ '@graph' ].map( ( n ) => n[ '@type' ] ) ).toEqual( [ 'Organization', 'WebSite' ] );
	expect( JSON.stringify( data ) ).not.toMatch( /telephone|address|aggregateRating|foundingDate/ );
	await site.goto( home + 'privacy-policy/' );
	const privacy = await read();
	expect( privacy.title ).toBe( 'Privacy Policy | Suscipio Consulting Inc.' );
	expect( privacy.robots ).toContain( 'noindex' );
	expect( privacy.canonical ).toBe( home + 'privacy-policy/' );
} );

test( 'no placeholders, invented contact details, trackers or third-party requests', async ( { site, home } ) => {
	for ( const path of [ '', 'privacy-policy/' ] ) {
		await site.goto( home + path );
		const text = await site.evaluate( () => document.body.innerText );
		expect( text ).not.toMatch( /\[[^\]]*\]|lorem|your city|years of experience|award/i );
		expect( text ).not.toMatch( /\+?\d[\d\s().-]{8,}\d/ );
		const hosts = await site.evaluate( () => [ ...new Set( performance.getEntriesByType( 'resource' ).map( ( r ) => new URL( r.name ).host ) ) ] );
		expect( hosts.filter( ( h ) => h && h !== new URL( home ).host ) ).toEqual( [] );
	}
} );
