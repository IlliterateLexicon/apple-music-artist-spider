// wait for inital sync
let time = Math.floor(Date.now() / 1000)
const synctime = await music.page.evaluate("$LP_SYNCTIME")
while ( time != synctime ) time = Math.floor(Date.now()/1000);

while ( true ) {
	// start timeout in background
	time = await Math.floor(Date.now() / 1000)
	let sync = music.page.evaluate("new Promise(r => setTimeout(r, $LP_LOOPTIME * 1000))")
	console.error(`js: [t+${time-synctime}] sync`)

	let albums = await music.getSongArtistsAlbums()
	
	//console.error(JSON.stringify(albums, null, 2))
	console.error(albums.length)

	// ync
	time = await Math.floor(Date.now() / 1000)
	console.log(albums?.join('\n'))
	console.error(`js: [t+${time-synctime}] wrote data. waiting for read.`)
	await sync 
}
	
// get all artists (based on all songs)

//const albums = await music.library.getAlbums()
//console.log("length: ", albums.length)
//console.log(JSON.stringify(albums, null, 2))

//let ttlA = await music.library.getTotal("artists")
//let songs = await music.library.getSongs()

// get all artists (based on all songs)
//let artists = songs.filter( Boolean ).map(song => song.artist.url).filter( Boolean )
//artists = ([...new Set(artists) ]).sort() // remove duplicates

//console.log("total artists: ", ttlA)
//console.log("      artists: ", artists.length)
