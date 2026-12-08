let time, sync, albums
do {
	// await inital sync; start timeout in background
	time = music.time()
	if ( time < music.synctime ) continue; music.log("sync")
	sync = music.page.evaluate(`new Promise(r => setTimeout(r, ${1000 * music.looptime}))`, { timeout: 86400000 })
	
	// [albums] <- [artists] <- [songs] <- [user library]
	albums = await music.getSongArtistsAlbums(1)
	console.log(albums.join('\n'))
	music.log(`wrote ${albums.length} urls. waiting for read.`)

	// sh reads at 3/4 of looptime; sync with sh
	await sync
} while ( true )
