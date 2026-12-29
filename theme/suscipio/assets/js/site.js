/* Header elevation, timeline reveal and menu behaviour. */
( () => {
	const root = document.documentElement;
	root.classList.add( 'js' );

	const header = document.querySelector( '.site-header' );
	if ( header ) {
		const raise = () => header.classList.toggle( 'is-raised', window.scrollY > 8 );
		window.addEventListener( 'scroll', raise, { passive: true } );
		raise();
	}

	const timeline = document.querySelector( '.horizon' );
	if ( timeline ) {
		if ( 'IntersectionObserver' in window ) {
			const seen = new IntersectionObserver( ( entries ) => {
				if ( entries.some( ( entry ) => entry.isIntersecting ) ) {
					timeline.classList.add( 'is-seen' );
					seen.disconnect();
				}
			}, { rootMargin: '0px 0px -25% 0px' } );
			seen.observe( timeline );
		} else {
			timeline.classList.add( 'is-seen' );
		}
	}

	/* Menu links point at sections of this page, so close the menu first. */
	document.addEventListener( 'click', ( event ) => {
		const link = event.target.closest( '.is-menu-open a[href*="#"]' );
		if ( link ) {
			link.closest( '.is-menu-open' ).querySelector( '.wp-block-navigation__responsive-container-close' )?.click();
		}
	} );
} )();
