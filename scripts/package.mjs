/* Builds dist/: the installable theme and plugin zips, the Blueprint, and the launch page.
   File dates and order are fixed, so the same source always gives the same zips. */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateRawSync, crc32 } from 'node:zlib';
import path from 'node:path';

const root = path.resolve( import.meta.dirname, '..' );
const dist = path.join( root, 'dist' );
const base = ( process.env.PUBLIC_BASE || 'https://eugene8aver.github.io/suscipio-website/' ).replace( /\/?$/, '/' );
const version = JSON.parse( readFileSync( path.join( root, 'package.json' ), 'utf8' ) ).version;

const list = ( dir ) => readdirSync( dir ).sort().filter( ( n ) => ! n.startsWith( '.' ) ).flatMap( ( n ) => {
	const file = path.join( dir, n );
	return statSync( file ).isDirectory() ? list( file ) : [ file ];
} );

/* Films are published once, beside the packages, and never packed into them. */
const zip = ( from, folder ) => {
	const local = [];
	const central = [];
	let offset = 0;
	for ( const file of list( from ).filter( ( f ) => ! f.endsWith( '.mp4' ) ) ) {
		const data = readFileSync( file );
		const squeezed = deflateRawSync( data, { level: 9 } );
		const store = squeezed.length >= data.length;
		const body = store ? data : squeezed;
		const name = Buffer.from( path.posix.join( folder, path.relative( from, file ).split( path.sep ).join( '/' ) ) );
		const head = Buffer.alloc( 26 );
		head.writeUInt16LE( 20, 0 );
		head.writeUInt16LE( 0x0800, 2 );
		head.writeUInt16LE( store ? 0 : 8, 4 );
		head.writeUInt16LE( 0, 6 );
		head.writeUInt16LE( 0x5c21, 8 ); // 1 January 2026
		head.writeUInt32LE( crc32( data ), 10 );
		head.writeUInt32LE( body.length, 14 );
		head.writeUInt32LE( data.length, 18 );
		head.writeUInt16LE( name.length, 22 );
		const signature = Buffer.from( [ 0x50, 0x4b, 3, 4 ] );
		local.push( signature, head, name, body );
		const entry = Buffer.alloc( 46 );
		entry.writeUInt32LE( 0x02014b50, 0 );
		entry.writeUInt16LE( 0x0314, 4 );
		head.copy( entry, 6 );
		entry.writeUInt32LE( ( 0o100644 << 16 ) >>> 0, 38 );
		entry.writeUInt32LE( offset, 42 );
		central.push( entry, name );
		offset += 30 + name.length + body.length;
	}
	const directory = Buffer.concat( central );
	const end = Buffer.alloc( 22 );
	end.writeUInt32LE( 0x06054b50, 0 );
	end.writeUInt16LE( central.length / 2, 8 );
	end.writeUInt16LE( central.length / 2, 10 );
	end.writeUInt32LE( directory.length, 12 );
	end.writeUInt32LE( offset, 16 );
	return Buffer.concat( [ ...local, directory, end ] );
};

/* The theme names the films it needs; a missing one must stop the build, not surface on the website. */
const films = JSON.parse( readFileSync( path.join( root, 'theme/suscipio/assets/film/films.json' ), 'utf8' ) );

rmSync( dist, { recursive: true, force: true } );
mkdirSync( path.join( dist, 'packages' ), { recursive: true } );
const packages = {};
for ( const [ slug, from ] of [ [ 'suscipio-theme', 'theme/suscipio' ], [ 'suscipio-site-plugin', 'plugin/suscipio-site' ] ] ) {
	const data = zip( path.join( root, from ), path.basename( from ) );
	const sha256 = createHash( 'sha256' ).update( data ).digest( 'hex' );
	/* The hash in the name means a browser or CDN can never pair old and new files. */
	packages[ slug ] = { file: `packages/${ slug }-${ version }-${ sha256.slice( 0, 8 ) }.zip`, sha256, bytes: data.length };
	writeFileSync( path.join( dist, packages[ slug ].file ), data );
}

const blueprint = readFileSync( path.join( root, 'playground/blueprint.json' ), 'utf8' )
	.replaceAll( '{{BASE}}', base )
	.replaceAll( '{{THEME_ZIP}}', packages[ 'suscipio-theme' ].file )
	.replaceAll( '{{PLUGIN_ZIP}}', packages[ 'suscipio-site-plugin' ].file )
	.replace( '"{{SETUP_PHP}}"', () => JSON.stringify( readFileSync( path.join( root, 'playground/setup.php' ), 'utf8' ) ) );
writeFileSync( path.join( dist, 'blueprint.json' ), JSON.stringify( JSON.parse( blueprint ), null, '\t' ) + '\n' );
writeFileSync( path.join( dist, 'build.json' ), JSON.stringify( { version, commit: process.env.GITHUB_SHA || null, packages }, null, '\t' ) + '\n' );

cpSync( path.join( root, 'launcher' ), dist, { recursive: true } );
const page = path.join( dist, 'index.html' );
writeFileSync( page, readFileSync( page, 'utf8' ).replaceAll( '{{BASE}}', base ).replace( '{{FILM_LARGE}}', films.growth.large ).replace( '{{FILM_SMALL}}', films.growth.small ) );
const assets = path.join( dist, 'assets' );
mkdirSync( assets, { recursive: true } );
for ( const file of [ 'images/suscipio-logo-480.webp', 'images/suscipio-icon-32.png', 'images/suscipio-icon-180.png', 'images/suscipio-social-1200.jpg', 'film/growth-start.webp', 'film/growth-start-small.webp', 'fonts/instrument-sans-latin.woff2', 'fonts/noto-serif-display-latin.woff2', 'fonts/OFL-instrument-sans.txt', 'fonts/OFL-noto-serif-display.txt' ] ) {
	cpSync( path.join( root, 'theme/suscipio/assets', file ), path.join( assets, path.basename( file ) ) );
}
mkdirSync( path.join( dist, 'media' ) );
for ( const file of Object.values( films ).flatMap( ( sizes ) => Object.values( sizes ) ) ) {
	cpSync( path.join( root, 'media', file ), path.join( dist, 'media', file ) );
}
console.log( packages );
