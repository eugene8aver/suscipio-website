/* Everything that moves: both films, their fallbacks, the service panels and the scroll scenes. */
import { test, expect } from './site.mjs';

const live = '.hero__film.is-live';
const time = ( site ) => site.evaluate( () => document.querySelector( '.film--growth video' ).currentTime );
/* Goes to a point of the opening scene: 0 is its start, 1 is the finished drawing. */
const travel = ( site, part ) => site.evaluate( ( p ) => {
	const hero = document.querySelector( '.hero' );
	const range = hero.offsetHeight - document.querySelector( '.hero__film' ).clientHeight + parseFloat( getComputedStyle( document.querySelector( '.advantages' ) ).marginTop );
	scrollTo( { top: range * p, behavior: 'instant' } );
	return range / innerHeight;
}, part );
const start = async ( site, page, home, motion = 'no-preference' ) => {
	await page.emulateMedia( { reducedMotion: motion } );
	await site.goto( home, { waitUntil: 'load' } );
};

test.beforeAll( async ( { shared } ) => {
	/* Off unless a test asks for it, because it stays installed for the whole file. */
	await shared.page.addInitScript( () => {
		const real = window.fetch;
		window.fetch = ( input, ...rest ) => String( input?.url || input ).endsWith( '.mp4' ) && localStorage.getItem( 'no-films' ) ? Promise.reject( new TypeError( 'Test: film blocked' ) ) : real( input, ...rest );
		const open = HTMLMediaElement.prototype.load;
		let stalled = false;
		HTMLMediaElement.prototype.load = function () {
			if ( localStorage.getItem( 'stall-once' ) && ! stalled ) { stalled = true; this.removeAttribute( 'src' ); }
			return open.call( this );
		};
	} );
} );
test.afterEach( async ( { site, page } ) => {
	await site.evaluate( () => { localStorage.removeItem( 'no-films' ); localStorage.removeItem( 'stall-once' ); } );
	await page.emulateMedia( { reducedMotion: 'reduce' } );
} );

test( 'the opening film fills the first screen, header included', async ( { site, page, home } ) => {
	await start( site, page, home );
	const box = await site.evaluate( () => { const b = document.querySelector( '.film--growth video' ).getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right - document.documentElement.clientWidth, bottom: b.bottom - innerHeight, fit: getComputedStyle( document.querySelector( '.film--growth video' ) ).objectFit }; } );
	expect( box.left ).toBeLessThanOrEqual( 0 );
	expect( box.top ).toBeLessThanOrEqual( 0 );
	expect( box.right ).toBeGreaterThanOrEqual( 0 );
	expect( box.bottom ).toBeGreaterThanOrEqual( 0 );
	expect( box.fit ).toBe( 'cover' );
} );

test( 'scrolling moves the opening film forward and back, within about one screen', async ( { site, page, home } ) => {
	await start( site, page, home );
	await site.waitForSelector( live, { timeout: 30_000 } );
	expect( await site.evaluate( () => document.querySelector( '.film--growth video' ).paused ), 'never plays by itself' ).toBe( true );
	const length = await site.evaluate( () => document.querySelector( '.film--growth video' ).duration );
	for ( const part of [ 0.25, 0.5, 0.75, 1, 0.6, 0.3, 0 ] ) {
		const screens = await travel( site, part );
		expect( screens ).toBeLessThan( 1.1 );
		await expect.poll( async () => Math.abs( await time( site ) - part ** 1.2 * ( length - 0.06 ) ), { message: `film position at ${ part }` } ).toBeLessThan( 0.12 );
	}
	await expect( site.locator( live ), 'kept up all the way' ).toHaveCount( 1 );
} );

test( 'the white steps rise over the film, each higher than the one before', async ( { site, page, home } ) => {
	await start( site, page, home );
	await travel( site, 1 );
	await site.evaluate( () => scrollBy( { top: innerHeight * 0.55, behavior: 'instant' } ) );
	await page.waitForTimeout( 400 );
	const [ film, ...tops ] = await site.evaluate( () => [ document.querySelector( '.hero__film' ), ...document.querySelectorAll( '.advantage' ) ].map( ( e, i ) => e.getBoundingClientRect()[ i ? 'top' : 'bottom' ] ) );
	expect( tops ).toHaveLength( 3 );
	expect( tops[ 0 ] ).toBeLessThan( film - 100 );
	expect( tops[ 1 ] ).toBeLessThan( tops[ 0 ] - 20 );
	expect( tops[ 2 ] ).toBeLessThan( tops[ 1 ] - 20 );
} );

test( 'the headline leaves before the drawing arrives, and comes back', async ( { site, page, home } ) => {
	await start( site, page, home );
	await travel( site, 0.5 );
	await expect.poll( () => site.evaluate( () => document.querySelector( '.hero h1' ).checkVisibility( { checkOpacity: true, checkVisibilityCSS: true } ) && +getComputedStyle( document.querySelector( '.hero__copy' ) ).opacity > 0.02 ) ).toBe( false );
	await travel( site, 0 );
	await expect( site.locator( '.hero h1' ) ).toBeInViewport();
} );

test( 'the conversation plays on screen, silently, pauses off screen and can be paused by hand', async ( { site, page, home } ) => {
	await start( site, page, home );
	const talk = site.locator( '.film--consultation' );
	const paused = () => talk.locator( 'video' ).evaluate( ( v ) => v.paused );
	await talk.evaluate( ( e ) => e.scrollIntoView( { block: 'center', behavior: 'instant' } ) );
	await expect.poll( paused, { timeout: 30_000 } ).toBe( false );
	expect( await talk.locator( 'video' ).evaluate( ( v ) => ( { muted: v.muted, loop: v.loop, controls: v.controls, inline: v.playsInline } ) ) ).toEqual( { muted: true, loop: true, controls: false, inline: true } );
	await talk.getByRole( 'button', { name: 'Pause the video' } ).click();
	await expect.poll( paused ).toBe( true );
	await talk.getByRole( 'button', { name: 'Play the video' } ).click();
	await expect.poll( paused ).toBe( false );
	await site.evaluate( () => scrollTo( { top: 0, behavior: 'instant' } ) );
	await expect.poll( paused ).toBe( true );
} );

test( 'without the films, the stills still tell the story and everything works', async ( { site, page, home } ) => {
	await site.evaluate( () => localStorage.setItem( 'no-films', '1' ) );
	await start( site, page, home );
	await page.waitForTimeout( 1500 );
	await expect( site.locator( live ) ).toHaveCount( 0 );
	const drawing = () => site.evaluate( () => +getComputedStyle( document.querySelector( '.film-end' ) ).opacity );
	expect( await drawing() ).toBeLessThan( 0.05 );
	await travel( site, 1 );
	await expect.poll( drawing ).toBeGreaterThan( 0.95 );
	expect( await site.evaluate( () => fetch( document.querySelector( '.film--consultation video' ).poster ).then( ( r ) => r.status ) ) ).toBe( 200 );
	await expect( site.locator( '.film__toggle' ) ).toHaveCount( 0 );
} );

test( 'a film that stalls while opening gets a second try', async ( { site, page, home } ) => {
	await site.evaluate( () => localStorage.setItem( 'stall-once', '1' ) );
	await start( site, page, home );
	await page.waitForTimeout( 2500 );
	await expect( site.locator( live ), 'the first try stalls' ).toHaveCount( 0 );
	await site.waitForSelector( live, { timeout: 15_000 } );
	await travel( site, 0.5 );
	await expect.poll( () => time( site ) ).toBeGreaterThan( 3 );
} );

test( 'reduced motion: no film is fetched, and both pictures are shown', async ( { site, page, home } ) => {
	await start( site, page, home, 'reduce' );
	await site.locator( '.film--consultation' ).evaluate( ( e ) => e.scrollIntoView( { block: 'center' } ) );
	await page.waitForTimeout( 1200 );
	expect( await site.evaluate( () => [ ...document.querySelectorAll( 'video' ) ].filter( ( v ) => v.currentSrc || ! v.paused ).length ) ).toBe( 0 );
	expect( await site.evaluate( () => performance.getEntriesByType( 'resource' ).filter( ( r ) => r.name.endsWith( '.mp4' ) ).length ) ).toBe( 0 );
	await expect( site.locator( '.film-end' ) ).toBeVisible();
} );

test( 'service panels: one opens at a time, by click and by keyboard, and says so', async ( { site, page } ) => {
	const button = ( i ) => site.locator( '.service' ).nth( i ).getByRole( 'button' );
	const link = ( i ) => site.locator( '.service' ).nth( i ).locator( '.service__details a' );
	await expect( button( 0 ) ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( link( 0 ) ).toBeVisible();
	await expect( link( 2 ), 'closed links cannot be reached' ).toBeHidden();
	await button( 2 ).click();
	await expect( link( 2 ) ).toBeVisible();
	await expect( link( 0 ) ).toBeHidden();
	await button( 3 ).focus();
	await page.keyboard.press( 'Enter' );
	await expect( button( 3 ) ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( button( 2 ) ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( site.locator( '.service.is-open' ) ).toHaveCount( 1 );
} );

test( 'the navigation marks the section being read', async ( { site } ) => {
	for ( const [ id, label ] of [ [ 'services', 'Services' ], [ 'why-us', 'Why Us' ], [ 'consultation', 'Contact' ] ] ) {
		await site.evaluate( ( target ) => scrollTo( { top: document.getElementById( target ).getBoundingClientRect().top + scrollY + 60, behavior: 'instant' } ), id );
		await expect( site.locator( '.site-header [aria-current=location]' ) ).toHaveText( label );
	}
} );

/* Takes the picture behind the words and compares its brightest areas with the colour of the text. */
test( 'words stay readable over the film at every point of the scroll', async ( { site, page, home } ) => {
	const { default: sharp } = await import( 'sharp' );
	const light = ( [ r, g, b ] ) => [ r, g, b ].map( ( c ) => ( c /= 255 ) <= 0.04045 ? c / 12.92 : ( ( c + 0.055 ) / 1.055 ) ** 2.4 ).reduce( ( sum, c, i ) => sum + c * [ 0.2126, 0.7152, 0.0722 ][ i ], 0 );
	const measured = {};
	for ( const [ width, height ] of [ [ 1440, 900 ], [ 1024, 768 ], [ 390, 844 ] ] ) {
		await page.setViewportSize( { width, height } );
		await start( site, page, home );
		await site.waitForSelector( live, { timeout: 30_000 } );
		for ( const part of [ 0, 0.5, 1 ] ) {
			await travel( site, part );
			await page.waitForTimeout( 1900 );
			const places = part ? '.site-nav a, .wp-block-navigation__responsive-container-open' : '.hero h1 strong, .hero h1, .hero__label, .hero__lower p, .site-nav a, .hero .is-style-outline a';
			const boxes = await site.locator( places ).evaluateAll( ( all ) => all.filter( ( e ) => e.checkVisibility( { checkVisibilityCSS: true } ) && ! e.closest( '.nav-cta' ) ).map( ( e ) => {
				const words = document.createRange(); words.selectNodeContents( e );
				const b = words.getBoundingClientRect();
				const css = getComputedStyle( e );
				return { name: ( e.textContent.trim() || 'menu button' ).slice( 0, 28 ), x: b.x, y: b.y, w: b.width, h: b.height, color: css.color.match( /[\d.]+/g ).slice( 0, 3 ).map( Number ), large: parseFloat( css.fontSize ) >= 24 };
			} ) );
			await site.evaluate( () => document.head.insertAdjacentHTML( 'beforeend', '<style id="no-words">.hero__copy, .site-nav { visibility: hidden !important } .site-nav * { visibility: hidden !important }</style>' ) );
			const { data, info } = await sharp( await page.screenshot( { scale: 'css' } ) ).removeAlpha().raw().toBuffer( { resolveWithObject: true } );
			await site.evaluate( () => document.getElementById( 'no-words' ).remove() );
			for ( const box of boxes ) {
				const levels = [];
				for ( let y = Math.max( 0, Math.floor( box.y ) ); y < Math.min( info.height, box.y + box.h ); y++ ) {
					for ( let x = Math.max( 0, Math.floor( box.x ) ); x < Math.min( info.width, box.x + box.w ); x++ ) {
						const i = ( y * info.width + x ) * 3;
						levels.push( light( data.subarray( i, i + 3 ) ) );
					}
				}
				const behind = levels.sort( ( a, b ) => a - b )[ Math.floor( levels.length * 0.95 ) ];
				const text = light( box.color );
				measured[ `${ width } at ${ part }: ${ box.name }` ] = { ratio: +( ( Math.max( text, behind ) + 0.05 ) / ( Math.min( text, behind ) + 0.05 ) ).toFixed( 2 ), needs: box.large ? 3 : 4.5 };
			}
		}
	}
	await page.setViewportSize( { width: 1440, height: 900 } );
	const lowest = Object.entries( measured ).sort( ( a, b ) => a[ 1 ].ratio - b[ 1 ].ratio );
	test.info().annotations.push( { type: 'contrast', description: JSON.stringify( lowest.slice( 0, 3 ) ) } );
	console.log( 'lowest contrast over the film:', JSON.stringify( lowest.slice( 0, 6 ) ) );
	expect( lowest.filter( ( [ , m ] ) => m.ratio < m.needs ) ).toEqual( [] );
} );
