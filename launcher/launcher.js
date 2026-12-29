/* Starts WordPress in the visitor's browser, applies the Blueprint, and shows the homepage.
   Each visitor gets a private temporary copy. Nothing they type leaves their browser. */
const $ = ( id ) => document.getElementById( id );
const launch = $( 'launch' );
const frame = $( 'site' );
const blueprintUrl = new URL( 'blueprint.json', import.meta.url ).href;

$( 'alternative' ).href = 'https://playground.wordpress.net/?' + new URLSearchParams( {
	'blueprint-url': blueprintUrl,
	login: 'no', // Otherwise WordPress.org signs the visitor in as an administrator.
	mode: 'seamless',
	storage: 'temp',
	'page-title': 'Suscipio Consulting Inc.',
} );
$( 'retry' ).addEventListener( 'click', () => window.location.reload() );

let done = 0;
const progress = ( value, text ) => {
	done = Math.max( done, value );
	$( 'line' ).style.setProperty( '--done', String( done ) );
	$( 'line' ).setAttribute( 'aria-valuenow', String( Math.round( done ) ) );
	if ( text ) {
		$( 'step' ).textContent = text;
	}
};

const stop = ( title, detail ) => {
	document.body.classList.add( 'is-stopped' );
	$( 'title' ).textContent = title;
	$( 'detail' ).textContent = detail;
	$( 'step' ).textContent = '';
	$( 'help' ).hidden = false;
	frame.hidden = true;
};

const start = async () => {
	if ( ! ( 'serviceWorker' in navigator ) || typeof WebAssembly !== 'object' ) {
		stop( 'This browser cannot open the preview', 'Private windows and older browsers can block the features it needs. Open this address in an ordinary window of a current Chrome, Edge, Safari or Firefox.' );
		return;
	}
	/* Offer a way out if a slow connection stalls, while loading carries on. */
	const slow = setTimeout( () => {
		$( 'detail' ).textContent = 'This is taking longer than usual, often because of a slow connection. It is still loading.';
		$( 'help' ).hidden = false;
	}, 60_000 );

	progress( 6, 'Downloading WordPress' );
	const [ blueprint, client ] = await Promise.all( [
		fetch( blueprintUrl, { cache: 'no-cache' } ).then( ( r ) => {
			if ( ! r.ok ) {
				throw new Error( `Blueprint: HTTP ${ r.status }` );
			}
			return r.json();
		} ),
		import( new URL( '/client/index.js', window.location.origin ).href ),
	] );
	progress( 14 );

	/* The largest wait has no reliable percentage, so the point eases towards the next milestone. */
	const ease = setInterval( () => progress( done + ( 58 - done ) * 0.06 ), 600 );
	frame.hidden = false;
	frame.classList.add( 'is-waiting' );
	const steps = blueprint.steps.length;
	let finished = 0;
	const captions = blueprint.steps.map( ( step ) => step.progress?.caption );

	await client.startPlaygroundWeb( {
		iframe: frame,
		remoteUrl: new URL( '/remote.html', window.location.origin ).href,
		blueprint,
		disableProgressBar: true,
		onClientConnected: () => {
			clearInterval( ease );
			progress( 60, captions[ 0 ] );
			/* WordPress itself is here, so the line is free: have the opening film ready for the first scroll. */
			const size = innerWidth >= 1100 && innerWidth * Math.min( devicePixelRatio || 1, 2 ) > 1300 ? 'large' : 'small';
			if ( ! navigator.connection?.saveData && ! matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) {
				fetch( new URL( 'media/' + document.body.dataset[ size ], import.meta.url ), { priority: 'low' } ).catch( () => {} );
			}
		},
		onBlueprintStepCompleted: () => {
			finished += 1;
			progress( 60 + ( 32 * finished ) / steps, captions[ finished ] || 'Opening the homepage' );
		},
	} );
	clearInterval( ease );
	progress( 96, 'Opening the homepage' );

	/* Reveal only once the homepage has really rendered. */
	const page = () => {
		try {
			return frame.contentDocument?.querySelector( 'iframe' )?.contentDocument;
		} catch {
			return null;
		}
	};
	const until = Date.now() + 30_000;
	while ( ! ( page()?.readyState === 'complete' && page().querySelector( '.site-header' ) ) ) {
		if ( Date.now() > until ) {
			throw new Error( 'The homepage did not appear.' );
		}
		await new Promise( ( r ) => setTimeout( r, 100 ) );
	}
	await page().fonts?.ready;
	/* Browsers show a frame's title as a floating tooltip over the whole website, so name it another way. */
	const inner = frame.contentDocument.querySelector( 'iframe' );
	inner.removeAttribute( 'title' );
	inner.setAttribute( 'aria-label', 'Suscipio Consulting Inc. website' );
	clearTimeout( slow );
	progress( 100, 'Ready' );
	frame.classList.remove( 'is-waiting' );
	launch.classList.add( 'is-done' );
	setTimeout( () => launch.remove(), 800 );
	frame.focus();
	performance.mark( 'preview-ready' );
};

start().catch( ( error ) => {
	console.error( error );
	stop( 'The preview did not open', 'Check your connection, then try again. If it still does not open, use the backup preview, which runs the same website on WordPress.org.' );
} );
