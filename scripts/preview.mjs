/* Serves dist/ at /suscipio-website/ next to a cached copy of the pinned Playground runtime,
   the same layout as the public site: node scripts/preview.mjs [port] */
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve( import.meta.dirname, '..' );
const port = Number( process.argv[ 2 ] || 9500 );
const prefix = '/suscipio-website/';
const runtime = process.env.RUNTIME_ORIGIN || 'https://eugene8aver.github.io';
const cache = path.join( root, '.playground/runtime' );
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm', zip: 'application/zip', webp: 'image/webp', mp4: 'video/mp4', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2' };

spawnSync( process.execPath, [ path.join( root, 'scripts/package.mjs' ) ], { stdio: 'inherit', env: { ...process.env, PUBLIC_BASE: `http://127.0.0.1:${ port }${ prefix }` } } );

createServer( async ( request, response ) => {
	const { pathname } = new URL( request.url, 'http://localhost' );
	const send = ( file ) => response.writeHead( 200, { 'content-type': types[ file.split( '.' ).pop() ] || 'application/octet-stream', 'access-control-allow-origin': '*' } ).end( readFileSync( file ) );
	const inside = ( base, rest ) => { const file = path.join( base, rest ); return file.startsWith( base ) ? file : base; };
	if ( pathname.startsWith( prefix ) ) {
		const file = inside( path.join( root, 'dist' ), pathname.slice( prefix.length ) || 'index.html' );
		return existsSync( file ) && statSync( file ).isFile() ? send( file ) : response.writeHead( 404 ).end();
	}
	const file = inside( cache, pathname.slice( 1 ) || 'index.html' );
	if ( ! existsSync( file ) || ! statSync( file ).isFile() ) {
		const upstream = await fetch( runtime + pathname ).catch( () => null );
		if ( ! upstream?.ok ) {
			return response.writeHead( upstream?.status || 502 ).end();
		}
		mkdirSync( path.dirname( file ), { recursive: true } );
		writeFileSync( file, Buffer.from( await upstream.arrayBuffer() ) );
	}
	send( file );
} ).listen( port, '127.0.0.1', () => console.log( `http://127.0.0.1:${ port }${ prefix }` ) );
