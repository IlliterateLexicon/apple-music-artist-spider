console.log("spider initiated!")

//const albums = await music.library.getAlbums()
//console.log("length: ", albums.length)
//console.log(JSON.stringify(albums, null, 2))

let ttlA = await music.library.getTotal("artists")
let songs = await music.library.getSongs()

// get all artists (based on all songs)
let artists = songs.filter( Boolean ).map(song => song.artist.url).filter( Boolean )
artists = ([...new Set(artists) ]).sort() // remove duplicates

//console.log("total artists: ", ttlA)
//console.log("      artists: ", artists.length)

console.log(JSON.stringify(artists, null, 2))
