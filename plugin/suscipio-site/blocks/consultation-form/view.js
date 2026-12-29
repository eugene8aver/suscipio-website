/* Consultation form: inline validation, submission without reload, service preselection. */
( () => {
	const wrap = document.querySelector( '.consultation-form' );
	const form = wrap?.querySelector( '.cf-form' );
	if ( ! form ) {
		return;
	}
	const live = wrap.querySelector( '.cf-live' );
	const success = wrap.querySelector( '.cf-success' );
	const button = form.querySelector( '.cf-submit' );
	const label = button.querySelector( '.cf-submit__label' );
	const buttonText = label.textContent;
	const controls = [ ...form.querySelectorAll( '[required]' ) ];
	const select = form.elements.sc_service;
	const calm = window.matchMedia( '(prefers-reduced-motion: reduce)' );

	const messages = {
		sc_name: 'Enter your name.',
		sc_business: 'Enter your business name.',
		sc_email: 'Enter your email address.',
		sc_service: 'Select a service, or choose “Not Sure”.',
		sc_message: 'Tell us briefly what you need help with.',
	};

	const check = ( field ) => {
		const value = field.value.trim();
		if ( ! value ) {
			return messages[ field.name ];
		}
		if ( field.type === 'email' && ! /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test( value ) ) {
			return 'Enter an email address like you@yourbusiness.com.';
		}
		return '';
	};

	const show = ( field, message ) => {
		const error = document.getElementById( `${ field.id }-error` );
		error.textContent = message;
		error.hidden = ! message;
		if ( message ) {
			field.setAttribute( 'aria-invalid', 'true' );
		} else {
			field.removeAttribute( 'aria-invalid' );
		}
	};

	const announce = ( message, type = 'error' ) => {
		live.textContent = '';
		if ( message ) {
			const box = document.createElement( 'div' );
			box.className = `cf-status is-${ type }`;
			box.textContent = message;
			live.append( box );
		}
	};

	controls.forEach( ( field ) => {
		/* Correct an error as soon as it is fixed, but never interrupt first-time typing. */
		field.addEventListener( 'input', () => {
			if ( field.hasAttribute( 'aria-invalid' ) ) {
				show( field, check( field ) );
			}
		} );
		field.addEventListener( 'blur', () => {
			if ( field.value.trim() ) {
				show( field, check( field ) );
			}
		} );
	} );

	const busy = ( on ) => {
		button.setAttribute( 'aria-disabled', String( on ) );
		button.classList.toggle( 'is-busy', on );
		label.textContent = on ? 'Sending your request' : buttonText;
	};

	form.addEventListener( 'submit', async ( event ) => {
		event.preventDefault();
		if ( button.classList.contains( 'is-busy' ) ) {
			return;
		}
		controls.forEach( ( field ) => show( field, check( field ) ) );
		const invalid = controls.filter( ( field ) => field.hasAttribute( 'aria-invalid' ) );
		if ( invalid.length ) {
			announce( invalid.length === 1 ? 'One field needs your attention.' : `${ invalid.length } fields need your attention.` );
			invalid[ 0 ].focus();
			return;
		}
		announce( '' );
		busy( true );
		try {
			const response = await fetch( window.location.href.split( '#' )[ 0 ], {
				method: 'POST',
				body: new FormData( form ),
				headers: { 'X-Requested-With': 'fetch', Accept: 'application/json' },
				credentials: 'same-origin',
			} );
			const result = await response.json();
			if ( result.ok ) {
				success.querySelector( '.cf-success__title' ).textContent = result.message.title;
				success.querySelector( '.cf-success__body' ).textContent = result.message.body;
				form.reset();
				form.hidden = true;
				success.hidden = false;
				success.focus( { preventScroll: true } );
				wrap.scrollIntoView( { block: 'center', behavior: calm.matches ? 'auto' : 'smooth' } );
			} else {
				Object.entries( result.errors || {} ).forEach( ( [ name, message ] ) => show( form.elements[ name ], message ) );
				announce( result.message );
				( form.querySelector( '[aria-invalid]' ) || live ).focus();
			}
		} catch {
			announce( 'Your request was not sent. Check your connection and try again.' );
			live.focus();
		} finally {
			busy( false );
		}
	} );

	wrap.querySelector( '.cf-again' ).addEventListener( 'click', () => {
		success.hidden = true;
		form.hidden = false;
		form.elements.sc_name.focus();
	} );

	/* Links such as ?service=controllership#consultation choose the service and move to the form. */
	const choose = ( value ) => {
		if ( ! [ ...select.options ].some( ( option ) => option.value === value ) ) {
			return;
		}
		success.hidden = true;
		form.hidden = false;
		select.value = value;
		show( select, '' );
		select.classList.remove( 'is-chosen' );
		void select.offsetWidth;
		select.classList.add( 'is-chosen' );
	};
	document.addEventListener( 'click', ( event ) => {
		const link = event.target.closest( 'a[href*="service="]' );
		if ( ! link || event.metaKey || event.ctrlKey || event.shiftKey ) {
			return;
		}
		const url = new URL( link.href );
		if ( url.pathname !== window.location.pathname || url.hash !== '#consultation' ) {
			return;
		}
		event.preventDefault();
		choose( url.searchParams.get( 'service' ) );
		const target = window.innerWidth < 1000 ? wrap : document.getElementById( 'consultation' );
		target.scrollIntoView( { behavior: calm.matches ? 'auto' : 'smooth', block: 'start' } );
		select.focus( { preventScroll: true } );
	} );
} )();
