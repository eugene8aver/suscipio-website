/* Draws the hand-made line illustrations used beside each service: node scripts/build-drawings.mjs
   They continue the chalk drawings in the opening film. The wobble comes from a fixed seed,
   so the same script always gives the same drawings. They hold no figures or data. */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const out = path.resolve( import.meta.dirname, '../theme/suscipio/assets/drawings' );
mkdirSync( out, { recursive: true } );

let seed = 7;
const random = () => { seed = ( seed * 16807 ) % 2147483647; return seed / 2147483647; };
const shake = ( n ) => ( random() - 0.5 ) * 2 * n;
const f = ( n ) => +n.toFixed( 1 );

/* A smooth curve through points. */
const curve = ( points ) => {
	let d = `M${ f( points[ 0 ][ 0 ] ) } ${ f( points[ 0 ][ 1 ] ) }`;
	for ( let i = 0; i < points.length - 1; i++ ) {
		const [ a, b, c, e ] = [ points[ i - 1 ] || points[ i ], points[ i ], points[ i + 1 ], points[ i + 2 ] || points[ i + 1 ] ];
		d += `C${ f( b[ 0 ] + ( c[ 0 ] - a[ 0 ] ) / 6 ) } ${ f( b[ 1 ] + ( c[ 1 ] - a[ 1 ] ) / 6 ) } ${ f( c[ 0 ] - ( e[ 0 ] - b[ 0 ] ) / 6 ) } ${ f( c[ 1 ] - ( e[ 1 ] - b[ 1 ] ) / 6 ) } ${ f( c[ 0 ] ) } ${ f( c[ 1 ] ) }`;
	}
	return d;
};
/* A straight stroke as a hand draws it: a slight bow, and ends that miss by a hair. */
const line = ( x1, y1, x2, y2, start = true ) => {
	const length = Math.hypot( x2 - x1, y2 - y1 );
	const bow = Math.min( 2.6, length * 0.012 + 0.4 );
	return `${ start ? `M${ f( x1 + shake( 0.8 ) ) } ${ f( y1 + shake( 0.8 ) ) }` : '' }Q${ f( ( x1 + x2 ) / 2 + shake( bow ) ) } ${ f( ( y1 + y2 ) / 2 + shake( bow ) ) } ${ f( x2 + shake( 0.9 ) ) } ${ f( y2 + shake( 0.9 ) ) }`;
};
const polyline = ( points ) => points.slice( 1 ).map( ( p, i ) => line( ...points[ i ], ...p, i === 0 ) ).join( '' );
const box = ( x, y, w, h ) => polyline( [ [ x, y ], [ x + w, y ], [ x + w, y + h ], [ x, y + h ], [ x, y - 1.5 ] ] );
const circle = ( x, y, r ) => curve( Array.from( { length: 15 }, ( _, i ) => { const a = -1.9 + ( i / 13 ) * Math.PI * 2; const q = r + shake( r * 0.025 ); return [ x + Math.cos( a ) * q, y + Math.sin( a ) * q ]; } ) );
/* Diagonal shading inside a rectangle, like the bars in the film. */
const hatch = ( x, y, w, h, gap = 11 ) => {
	let d = '';
	for ( let c = gap; c < w + h; c += gap ) {
		const from = c < h ? [ x, y + c ] : [ x + c - h, y + h ];
		const to = c < w ? [ x + c, y ] : [ x + w, y + c - w ];
		d += line( from[ 0 ] + 1.5, from[ 1 ] - 1.5, to[ 0 ] - 1.5, to[ 1 ] + 1.5 );
	}
	return d;
};
const arrow = ( x, y, angle, size = 13 ) => polyline( [ -2.55, 0, 2.55 ].map( ( turn, i ) => ( i === 1 ? [ x, y ] : [ x + Math.cos( angle + turn ) * size, y + Math.sin( angle + turn ) * size ] ) ) );
/* A line of handwriting too small to read. */
const scribble = ( x1, x2, y ) => curve( Array.from( { length: Math.round( ( x2 - x1 ) / 5 ) + 1 }, ( _, i ) => [ x1 + i * 5, y + ( i % 2 ? -3.4 : 2.2 ) + shake( 1.6 ) ] ) );

const drawing = ( name, w, h, strokes ) => {
	/* Each stroke waits for the one before it. */
	const paths = strokes.map( ( [ d, kind = '', at ], i ) => `<path class="stroke${ kind ? ` stroke--${ kind }` : '' }" style="--at:${ at ?? i }" pathLength="1" d="${ d }"/>` );
	writeFileSync( path.join( out, `${ name }.svg` ), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ w } ${ h }" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><style>.stroke--light{stroke:var(--light,#b98f1f);stroke-width:3.4}.stroke--faint{opacity:.55}</style>${ paths.join( '' ) }</svg>\n` );
};

/* Fractional CFO: what happened, where you stand today, and the routes ahead. */
drawing( 'forecast', 480, 300, [
	[ line( 14, 280, 462, 280 ), '', 0 ],
	[ arrow( 464, 280, 0 ), '', 3.2 ], // An arrowhead waits until its line arrives.
	...[ [ 34, 52 ], [ 92, 84 ], [ 150, 122 ] ].flatMap( ( [ x, h ], i ) => [ [ box( x, 278 - h, 42, h ), '', 1 + i ], [ hatch( x, 278 - h, 42, h ), 'faint', 1.6 + i ] ] ),
	[ curve( [ [ 236, 118 ], [ 300, 112 ], [ 380, 128 ], [ 446, 122 ] ] ), 'faint', 5 ],
	[ curve( [ [ 236, 118 ], [ 300, 140 ], [ 380, 186 ], [ 446, 204 ] ] ), 'faint', 5.4 ],
	[ polyline( [ [ 28, 206 ], [ 66, 180 ], [ 110, 172 ], [ 172, 120 ], [ 236, 118 ] ] ), 'light', 3 ],
	[ circle( 236, 118, 8.5 ), 'light', 5 ],
	[ curve( [ [ 236, 118 ], [ 292, 84 ], [ 352, 72 ], [ 440, 24 ] ] ), 'light', 5.8 ],
	[ arrow( 442, 23, -0.5, 17 ), 'light', 9 ],
] );

/* Controllership: every line of the ledger checked, then ruled off twice, the way books are closed. */
const rows = [ [ 116, 232 ], [ 116, 206 ], [ 116, 252 ], [ 116, 220 ] ];
drawing( 'ledger', 480, 300, [
	[ box( 86, 14, 308, 272 ), '', 0 ],
	[ line( 88, 54, 392, 54 ) + line( 300, 16, 300, 284 ), '', 1 ],
	[ scribble( 108, 190, 36 ), 'faint', 1.6 ],
	...rows.flatMap( ( [ a, b ], i ) => { const y = 84 + i * 39; return [ [ line( 100, y + 14, 380, y + 14 ), 'faint', 2 + i * 0.5 ], [ scribble( a, b, y ), '', 2.3 + i * 0.5 ], [ polyline( [ [ 330, y - 2 ], [ 339, y + 8 ], [ 362, y - 16 ] ] ), 'light', 3.6 + i * 0.7 ] ]; } ),
	[ scribble( 220, 282, 252 ), '', 6 ],
	[ line( 310, 252, 382, 252 ), '', 6.4 ],
	[ line( 308, 263, 384, 262 ) + line( 308, 270, 384, 269 ), 'light', 6.8 ],
] );

/* ERP: separate sheets feeding one system. */
const sheet = ( x, y ) => box( x, y, 92, 62 ) + line( x, y + 20, x + 92, y + 20 ) + line( x, y + 41, x + 92, y + 41 ) + line( x + 31, y, x + 31, y + 62 ) + line( x + 61, y, x + 61, y + 62 );
drawing( 'connect', 480, 300, [
	[ sheet( 34, 14 ), '', 0 ],
	[ sheet( 10, 118 ), '', 0.8 ],
	[ sheet( 38, 222 ), '', 1.6 ],
	[ box( 270, 56, 194, 164 ), '', 2.6 ],
	[ line( 272, 84, 462, 84 ) + circle( 284, 70, 3.4 ) + circle( 298, 70, 3.4 ), '', 3.2 ],
	[ line( 342, 222, 334, 254 ) + line( 392, 222, 400, 254 ) + line( 312, 256, 424, 256 ), '', 3.4 ],
	[ curve( [ [ 128, 45 ], [ 178, 48 ], [ 206, 118 ], [ 266, 128 ] ] ), 'light', 3.8 ],
	[ curve( [ [ 104, 149 ], [ 150, 146 ], [ 210, 142 ], [ 266, 140 ] ] ), 'light', 4.3 ],
	[ curve( [ [ 132, 253 ], [ 180, 250 ], [ 206, 166 ], [ 266, 152 ] ] ), 'light', 4.8 ],
	[ box( 292, 158, 26, 44 ) + box( 330, 138, 26, 64 ) + box( 368, 118, 26, 84 ), '', 5.4 ],
	[ hatch( 292, 158, 26, 44, 9 ) + hatch( 330, 138, 26, 64, 9 ) + hatch( 368, 118, 26, 84, 9 ), 'faint', 6 ],
	[ polyline( [ [ 412, 140 ], [ 423, 153 ], [ 446, 118 ] ] ), 'light', 6.6 ],
] );

/* Process improvement: the knot, then the straight run from quote to invoice to payment. */
const knot = Array.from( { length: 84 }, ( _, i ) => { const t = i / 83; const fade = Math.sin( Math.PI * Math.min( 1, t * 1.06 ) ) ** 0.45; return [ 22 + t * 170 + Math.sin( t * 41 + 0.6 ) * 52 * fade, 196 + Math.sin( t * 53 ) * 78 * fade * ( 1 - t * 0.35 ) ]; } );
drawing( 'untangle', 480, 300, [
	[ curve( [ [ 2, 200 ], ...knot, [ 214, 197 ] ] ), '', 0 ],
	[ line( 214, 197, 458, 196 ), 'light', 3.4 ],
	[ arrow( 462, 196, 0, 17 ), 'light', 6.6 ],
	[ box( 240, 96, 46, 62 ) + scribble( 250, 276, 114 ) + scribble( 250, 270, 128 ), '', 4.2 ],
	[ box( 318, 96, 46, 62 ) + scribble( 328, 354, 114 ) + line( 328, 130, 354, 130 ) + line( 328, 142, 354, 142 ), '', 4.9 ],
	[ circle( 420, 128, 29 ) + curve( [ [ 430, 117 ], [ 419, 111 ], [ 410, 119 ], [ 420, 127 ], [ 430, 136 ], [ 420, 145 ], [ 409, 139 ] ] ) + line( 420, 105, 420, 151 ), '', 5.6 ],
	[ circle( 263, 196, 6 ) + circle( 341, 196, 6 ) + circle( 420, 196, 6 ), 'light', 6.2 ],
] );

/* Why Suscipio: a ruled past, one point for today, and a line that climbs off the page. */
let ticks = '';
for ( let x = 8; x < 398; x += 13 ) { ticks += `M${ x } 226V${ ( Math.round( x / 13 ) % 4 ) ? 214 : 202 }`; }
const still = 'vector-effect="non-scaling-stroke"';
writeFileSync( path.join( out, 'horizon.svg' ), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 240" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path ${ still } d="M0 226H400${ ticks }"/><path class="stroke--light" ${ still } stroke="#b98f1f" d="M400 226C500 226 560 208 640 168S800 96 868 74S960 30 1000 6"/></svg>\n` );
console.log( 'drawn' );
