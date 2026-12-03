// wait for inital sync
let time = Math.floor(Date.now() / 1000)
const synctime = await music.page.evaluate("$LP_SYNCTIME")
while ( time != synctime ) time = Math.floor(Date.now()/1000);

while ( true ) {
	// start timeout in background
	console.error("js: sync t+"+ (Math.floor(Date.now()/1000)-synctime))
	let sync = music.page.evaluate("new Promise(r => setTimeout(r, 20 * 1000))")

	// get relavent data
	let songs, artists
	songs   = ( await music.library.getSongs() ).filter(Boolean)
	artists = songs.map(song => song.artist.url).filter(Boolean)
	artists = ([...new Set(artists) ]).sort() // remove duplicate entries and sort
	//console.log(`{\n\t1072351002: "https://music.apple.com/us/artist/fraxiom/1072351002"\n}`)
	// log data 
	
	artists.forEach(artist => console.log(artist));
	console.error("js: data logged")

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
