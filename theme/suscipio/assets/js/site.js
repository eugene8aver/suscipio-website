/* Suscipio: the film that scrolling plays, service panels, scroll-linked scenes and small responses.
   Everything here is an addition. Without it the page is complete, just still. */
( () => {
	const root = document.documentElement;
	const reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' );
	const wide = window.matchMedia( '(min-width: 1100px)' );
	const pointer = window.matchMedia( '(hover: hover) and (pointer: fine)' );
	const $ = ( selector, scope = document ) => scope.querySelector( selector );
	const $$ = ( selector, scope = document ) => [ ...scope.querySelectorAll( selector ) ];
	const clamp = ( n, low = 0, high = 1 ) => Math.min( high, Math.max( low, n ) );
	const moving = () => ! reduced.matches;
	root.classList.add( 'js' );

	/* ---------- Scroll scenes: one listener, positions measured only when the layout changes ---------- */
	const scenes = [];
	let view = { w: 0, h: 0 };
	let queued = false;
	const scene = ( element, update ) => element && scenes.push( { element, update, top: 0, height: 0 } );
	const run = () => {
		queued = false;
		const y = window.scrollY;
		scenes.forEach( ( s ) => s.update( { y, top: s.top, height: s.height, /* 0 as it enters the screen, 1 as it leaves */ pass: clamp( ( y + view.h - s.top ) / ( view.h + s.height ) ) } ) );
	};
	const queue = () => {
		if ( ! queued ) {
			queued = true;
			requestAnimationFrame( run );
		}
	};
	const measure = () => {
		view = { w: root.clientWidth, h: window.innerHeight };
		scenes.forEach( ( s ) => {
			const box = s.element.getBoundingClientRect();
			s.top = box.top + window.scrollY;
			s.height = box.height;
		} );
		queue();
	};

	/* ---------- Films ---------- */
	/* The whole file is fetched first, then played from memory. Seeking is instant that way, and it works
	   in every browser even when a service worker answers requests, as it does in the client preview. */
	const load = async ( video ) => {
		if ( navigator.connection?.saveData || /2g/.test( navigator.connection?.effectiveType ) ) {
			throw new Error( 'A slow or metered connection.' );
		}
		const pixels = video.clientWidth * Math.min( window.devicePixelRatio || 1, 2 );
		/* Without a referrer, the preview's service worker leaves the request alone. With one, it would look for the film inside WordPress. */
		const response = await fetch( pixels > 1300 && wide.matches ? video.dataset.large : video.dataset.small, { referrerPolicy: 'no-referrer' } );
		if ( ! response.ok ) {
			throw new Error( `Film: ${ response.status }` );
		}
		video.muted = true;
		video.preload = 'auto';
		const film = URL.createObjectURL( new Blob( [ await response.arrayBuffer() ], { type: 'video/mp4' } ) );
		const attempt = ( patience ) => new Promise( ( resolve, reject ) => {
			video.addEventListener( 'loadeddata', resolve, { once: true } );
			video.addEventListener( 'error', () => reject( new Error( 'Film: cannot be played.' ) ), { once: true } );
			setTimeout( () => reject( new Error( 'Film: took too long.' ) ), patience );
			video.src = film;
			video.load();
		} );
		/* A browser occasionally stalls while opening a film. The file is already here, so a second try costs nothing. */
		await attempt( 5000 ).catch( () => attempt( 15000 ) );
	};
	const quietly = ( promise ) => promise.catch( () => {} ); // The stills already on the page stay in place.

	/* ---------- Opening film: scrolling moves it forward and back ---------- */
	const hero = $( '.hero' );
	const steps = $( '.advantages' );
	const header = $( '.site-header' );
	if ( hero ) {
		const stage = $( '.hero__film', hero );
		const video = $( '.film--growth video', hero );
		let target = 0;
		let shown = 0;
		let live = false;
		let frame = 0;
		let asked = 0;

		/* The picture rarely fits the screen exactly, so the view follows the pen: film time, then the point it looks at. */
		const track = ( keys ) => ( t ) => {
			const i = Math.max( 1, keys.findIndex( ( [ at ] ) => at >= t ) );
			const [ [ a, from ], [ b, to ] ] = [ keys[ i - 1 ], keys[ i ] ];
			const part = clamp( ( t - a ) / ( b - a ) );
			return from + ( to - from ) * part * part * ( 3 - 2 * part );
		};
		const upright = track( [ [ 0, 0.19 ], [ 0.24, 0.19 ], [ 0.44, 0.5 ], [ 0.56, 0.6 ], [ 0.67, 0.84 ], [ 0.72, 0.84 ], [ 0.86, 0.27 ], [ 1, 0.27 ] ] );
		const level = track( [ [ 0, 0.2 ], [ 0.3, 0.2 ], [ 0.6, 0.8 ], [ 0.75, 0.8 ], [ 1, 0.5 ] ] );
		const tilt = track( [ [ 0, 92 ], [ 0.3, 92 ], [ 0.72, 14 ], [ 1, 6 ] ] );
		const paint = () => {
			/* The film starts gently while the headline is still being read. */
			const t = shown ** 1.2;
			const part = view.w / Math.max( view.w, stage.clientHeight * 16 / 9 );
			stage.style.setProperty( '--look', part > 0.75 ? `${ level( t ) * 100 }%` : `${ clamp( ( upright( t ) - part / 2 ) / ( 1 - part ) ) * 100 }%` );
			stage.style.setProperty( '--tilt', `${ tilt( t ) }%` );
			stage.style.setProperty( '--film', t.toFixed( 4 ) );
			hero.style.setProperty( '--lift', clamp( ( shown - 0.02 ) / 0.23 ).toFixed( 4 ) );
			hero.classList.toggle( 'is-away', shown > 0.22 );
			if ( live && ! video.seeking ) {
				const time = t * ( video.duration - 0.06 );
				if ( Math.abs( video.currentTime - time ) > 0.02 ) {
					asked = performance.now();
					video.currentTime = time;
				}
			} else if ( live && performance.now() - asked > 1500 ) {
				live = false; // This device cannot keep up: go back to the two stills.
				stage.classList.remove( 'is-live' );
			}
		};
		const follow = () => {
			frame = 0;
			const gap = target - shown;
			shown = Math.abs( gap ) < 0.0008 ? target : shown + gap * 0.2;
			paint();
			if ( shown !== target || ( live && video.seeking ) ) {
				frame = requestAnimationFrame( follow );
			}
		};
		const nudge = () => {
			if ( ! frame ) {
				frame = requestAnimationFrame( follow );
			}
		};
		scene( hero, ( { y, top, height } ) => {
			const overlap = steps ? Math.max( 0, -parseFloat( getComputedStyle( steps ).marginTop ) ) : 0;
			target = moving() ? clamp( ( y - top ) / Math.max( 1, height - stage.clientHeight - overlap ) ) : 0;
			nudge();
			/* The bar turns solid just before the white steps reach it. */
			header?.classList.toggle( 'is-over', y < top + height - overlap - header.offsetHeight - 8 );
		} );
		if ( video ) {
			video.addEventListener( 'seeked', nudge );
			const begin = () => moving() && quietly( load( video ).then( async () => {
				await video.play().then( () => video.pause() ).catch( () => {} ); // Safari only draws frames after a first play.
				live = true;
				stage.classList.add( 'is-live' );
				nudge();
			} ) );
			const soon = () => ( window.requestIdleCallback || setTimeout )( begin, { timeout: 1200 } );
			document.readyState === 'complete' ? soon() : window.addEventListener( 'load', soon, { once: true } );
		}
	}
	if ( header && ! hero ) {
		scene( document.body, ( { y } ) => header.classList.toggle( 'is-raised', y > 8 ) );
	}

	/* ---------- White steps: each rises a little later than the one before ---------- */
	$$( '.advantage' ).forEach( ( step, i ) => scene( steps, ( { y, top } ) => {
		step.style.setProperty( '--rise', clamp( ( y + view.h - top ) / ( view.h * 0.42 ) - i * 0.12 ).toFixed( 3 ) );
	} ) );

	/* ---------- Service panels ---------- */
	const panels = $$( '.service' );
	const open = ( panel, on = true ) => {
		panels.forEach( ( other ) => {
			const show = other === panel && on;
			other.classList.toggle( 'is-open', show );
			$( 'button', other )?.setAttribute( 'aria-expanded', String( show ) );
		} );
	};
	panels.forEach( ( panel, i ) => {
		const more = $( '.service__more', panel );
		const name = $( '.service__name', panel );
		more.id ||= `service-details-${ i + 1 }`;
		const button = document.createElement( 'button' );
		button.type = 'button';
		button.setAttribute( 'aria-controls', more.id );
		button.append( ...name.childNodes );
		name.append( button );
		/* Side by side, one panel is always open. Stacked on a phone, a second tap closes it. */
		panel.addEventListener( 'click', ( event ) => {
			if ( ! event.target.closest( 'a' ) && ! ( wide.matches && panel.classList.contains( 'is-open' ) ) && ( event.target.closest( 'button' ) || ! panel.classList.contains( 'is-open' ) ) ) {
				open( panel, ! panel.classList.contains( 'is-open' ) );
			}
		} );
		let pause;
		panel.addEventListener( 'pointerenter', ( event ) => {
			if ( event.pointerType === 'mouse' && pointer.matches && wide.matches && moving() ) {
				pause = setTimeout( () => open( panel ), 160 );
			}
		} );
		panel.addEventListener( 'pointerleave', () => clearTimeout( pause ) );
	} );
	if ( panels.length ) {
		open( panels[ 0 ] );
	}

	/* ---------- Looking back, looking ahead ---------- */
	scene( $( '.horizon' ), ( { pass } ) => $( '.horizon' ).style.setProperty( '--reach', moving() ? clamp( ( pass - 0.12 ) / 0.46 ).toFixed( 4 ) : 1 ) );

	const points = $$( '.commitment' );
	scene( $( '.why__points' ), ( { y, top, height } ) => {
		const middle = clamp( ( y + view.h * 0.55 - top ) / height );
		points[ 0 ]?.parentElement.style.setProperty( '--reach', middle.toFixed( 4 ) );
		points.forEach( ( point, i ) => point.classList.toggle( 'is-current', Math.min( points.length - 1, Math.floor( middle * points.length ) ) === i ) );
	} );

	/* The conversation plays only while it is on screen, and can be paused. */
	const talk = $( '.film--consultation' );
	if ( talk && 'IntersectionObserver' in window ) {
		const video = $( 'video', talk );
		let state = 'idle';
		let held = false;
		let near = false;
		const toggle = document.createElement( 'button' );
		toggle.type = 'button';
		toggle.className = 'film__toggle';
		const sync = () => {
			if ( state !== 'ready' ) {
				return;
			}
			if ( near && ! held && ! document.hidden ) {
				quietly( video.play() );
			} else {
				video.pause();
			}
			toggle.classList.toggle( 'is-paused', held );
			toggle.setAttribute( 'aria-label', held ? 'Play the video' : 'Pause the video' );
		};
		toggle.addEventListener( 'click', () => {
			held = ! held;
			sync();
		} );
		document.addEventListener( 'visibilitychange', sync );
		new IntersectionObserver( ( [ entry ] ) => {
			if ( entry.isIntersecting && state === 'idle' && moving() ) {
				state = 'loading';
				quietly( load( video ).then( () => {
					state = 'ready';
					video.loop = true;
					talk.classList.add( 'is-live' );
					talk.append( toggle );
					sync();
				} ) );
			}
		}, { rootMargin: '120% 0px' } ).observe( talk );
		new IntersectionObserver( ( [ entry ] ) => {
			near = entry.isIntersecting;
			sync();
		}, { threshold: 0.3 } ).observe( talk );
	}

	/* ---------- Depth: photographs move slightly slower than the page ---------- */
	$$( '.local figure' ).forEach( ( figure ) => scene( figure, ( { pass } ) => figure.style.setProperty( '--shift', moving() ? ( pass * 2 - 1 ).toFixed( 4 ) : 0 ) ) );

	/* ---------- Things that happen once, on arrival ---------- */
	const arrive = ( elements, name, margin = '0px 0px -18% 0px' ) => {
		if ( ! ( 'IntersectionObserver' in window ) ) {
			elements.forEach( ( element ) => element.classList.add( name ) );
			return;
		}
		const watcher = new IntersectionObserver( ( entries ) => entries.filter( ( entry ) => entry.isIntersecting ).forEach( ( { target } ) => {
			target.classList.add( name );
			watcher.unobserve( target );
		} ), { rootMargin: margin } );
		elements.forEach( ( element ) => watcher.observe( element ) );
	};
	const headings = $$( '.site-main h2' ).filter( ( h ) => ! h.closest( '.advantages, .prose' ) && h.getBoundingClientRect().top > window.innerHeight );
	headings.forEach( ( h ) => h.classList.add( 'ink' ) );
	arrive( headings, 'is-inked' );
	arrive( panels, 'is-seen', '0px 0px -22% 0px' );
	arrive( $$( '.steps' ), 'is-seen' );

	/* ---------- Header: mark the section being read ---------- */
	const links = $$( '.site-nav a[href*="#"]' ).filter( ( link ) => ! link.closest( '.nav-cta' ) );
	const areas = links.map( ( link ) => [ link, document.getElementById( new URL( link.href ).hash.slice( 1 ) ) ] ).filter( ( [ , area ] ) => area );
	areas.forEach( ( [ link, area ] ) => scene( area, ( { y, top, height } ) => {
		const line = y + view.h * 0.4;
		const here = line >= top && line < top + height;
		link.classList.toggle( 'is-here', here );
		here ? link.setAttribute( 'aria-current', 'location' ) : link.removeAttribute( 'aria-current' );
	} ) );
	/* Menu links point at sections of this page, so close the menu first. */
	document.addEventListener( 'click', ( event ) => {
		const link = event.target.closest( '.is-menu-open a[href*="#"]' );
		link?.closest( '.is-menu-open' ).querySelector( '.wp-block-navigation__responsive-container-close' )?.click();
	} );

	window.addEventListener( 'scroll', queue, { passive: true } );
	window.addEventListener( 'resize', measure );
	window.addEventListener( 'load', measure );
	if ( 'ResizeObserver' in window ) {
		new ResizeObserver( measure ).observe( document.body );
	}
	reduced.addEventListener( 'change', () => {
		root.classList.toggle( 'motion', moving() );
		root.classList.toggle( 'still', ! moving() );
		measure();
	} );
	measure();
} )();
