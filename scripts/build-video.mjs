/* Prepares the two supplied films for the web: node scripts/build-video.mjs [originals-dir]
   Originals stay untouched and are not committed. Needs ffmpeg.
   - growth: played by scrolling, so every fourth frame is a key frame and there is no sound.
   - consultation: plays on its own, so it is a small, seamless loop.
   File names carry a hash of the content, so a browser never mixes old and new versions. */
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';

const root = path.resolve( import.meta.dirname, '..' );
const originals = path.resolve( process.argv[ 2 ] || path.join( root, 'media-originals' ) );
const media = path.join( root, 'media' );
const posters = path.join( root, 'theme/suscipio/assets/film' );
const work = mkdtempSync( path.join( os.tmpdir(), 'film-' ) );
for ( const dir of [ media, posters ] ) {
	rmSync( dir, { recursive: true, force: true } );
	mkdirSync( dir, { recursive: true } );
}
const ffmpeg = ( ...args ) => promisify( execFile )( 'ffmpeg', [ '-v', 'error', '-y', '-threads', '3', ...args.flat() ] );
/* The originals are 854 x 480. Enlarging here, with sharpening, looks better than letting the browser do it. */
const enlarge = ( w, h ) => `deblock=filter=weak:block=8,scale=${ w }:${ h }:flags=lanczos,cas=0.55,format=yuv420p`;
const x264 = ( crf, gop ) => [ '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', crf, '-g', gop, '-keyint_min', gop, '-sc_threshold', '0', '-movflags', '+faststart' ].map( String );

const films = {};
const publish = ( name, size, file ) => {
	const hash = createHash( 'sha256' ).update( readFileSync( file ) ).digest( 'hex' ).slice( 0, 8 );
	const target = `${ name }-${ size }-${ hash }.mp4`;
	writeFileSync( path.join( media, target ), readFileSync( file ) );
	( films[ name ] ??= {} )[ size ] = target;
};
const poster = async ( name, source, at, w, h ) => {
	const png = path.join( work, `${ name }.png` );
	await ffmpeg( '-ss', String( at ), '-i', source, '-frames:v', '1', '-vf', enlarge( w, h ).replace( ',format=yuv420p', '' ), png );
	for ( const [ suffix, width ] of [ [ '', w ], [ '-small', 960 ] ] ) {
		await sharp( png ).resize( width ).webp( { quality: 74, effort: 6 } ).toFile( path.join( posters, `${ name }${ suffix }.webp` ) );
	}
};

const growth = path.join( originals, 'growth.mp4' );
const jobs = [ [ 'large', 1600, 900, 28 ], [ 'small', 1138, 640, 28 ] ].map( async ( [ size, w, h, crf ] ) => {
	const file = path.join( work, `growth-${ size }.mp4` );
	await ffmpeg( '-i', growth, '-an', '-vf', `select='not(mod(n,2))',setpts=N/24/TB,${ enlarge( w, h ) }`, '-r', '24', x264( crf, 4 ), '-bf', '0', file );
	publish( 'growth', size, file );
} );

/* The last 0.8 s dissolves into the first, so the loop has no visible jump. */
const consultation = path.join( originals, 'consultation.mp4' );
const seconds = Number( execFileSync( 'ffprobe', [ '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=duration', '-of', 'csv=p=0', consultation ] ) );
const fade = 0.8;
jobs.push( ...[ [ 'large', 1600, 900, 26 ], [ 'small', 960, 540, 27 ] ].map( async ( [ size, w, h, crf ] ) => {
	const file = path.join( work, `consultation-${ size }.mp4` );
	await ffmpeg( '-i', consultation, '-an', '-filter_complex', `[0:v]fps=24,split[a][b];[a]trim=${ fade }:${ seconds },setpts=PTS-STARTPTS[main];[b]trim=0:${ fade },setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=${ fade }:offset=${ ( seconds - 2 * fade ).toFixed( 3 ) },${ enlarge( w, h ) }[v]`, '-map', '[v]', x264( crf, 48 ), file );
	publish( 'consultation', size, file );
} ) );
jobs.push( poster( 'growth-start', growth, 0.4, 1600, 900 ), poster( 'growth-complete', growth, 19, 1600, 900 ), poster( 'consultation', consultation, 12.4, 1600, 900 ) );
await Promise.all( jobs );

writeFileSync( path.join( posters, 'films.json' ), JSON.stringify( Object.fromEntries( [ 'growth', 'consultation' ].map( ( name ) => [ name, { large: films[ name ].large, small: films[ name ].small } ] ) ), null, '\t' ) + '\n' );
rmSync( work, { recursive: true, force: true } );
for ( const dir of [ media, posters ] ) {
	for ( const file of readdirSync( dir ) ) { console.log( `${ ( readFileSync( path.join( dir, file ) ).length / 1024 ).toFixed( 0 ).padStart( 6 ) } KB  ${ file }` ); }
}
