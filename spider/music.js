let music = {}

const numWithSign = new Intl.NumberFormat("en-US", {signDisplay: "always"})

// some utility functions
music.time  =    () => { return Math.floor(Date.now() / 1000) }
music.log   = (msg) => { console.error(`js: [sync${numWithSign.format(music.time()-music.synctime)}] ${msg}`) }
music.lpenv = async (env) => { return await music.page.evaluate(`"$LP_${env.toUpperCase()}"`) }
music.sleep = async (sec) => { return await music.page.evaluate(`new Promise(r => setTimeout(r, ${sec*1000}))`, { timeout: 864 * 100000 }) }

// create page, goto origin, load env varibles
music.init = async function() {
	[ this.page, this.origin, this.apibase ] = [ new Page(), "music.apple.com", "api.music.apple.com/v1" ]
	await this.page.goto(music.origin) 

	this.synctime  = await this.lpenv("synctime")
	this.looptime  = await this.lpenv("looptime")
	this.userToken = await this.lpenv("usertoken")
	this.authToken = await this.lpenv("authtoken")
	music.log(`sync=${this.synctime}; loop=${this.looptime}`)
	if ( this.authToken == "\$LP_AUTHTOKEN" ) console.log(await this.page.evaluate(`new URLSearchParams(new URL(document.body.querySelector("iframe").src).search).get("devToken")`));
}

// send an async request to the apple music api 
music.request = async function (href, ...q) {
	const endpoint = `https://${this.apibase}/${href}?${encodeURI(q.join("&"))}`
	const headers  = `{ headers: { accept: '*/*', authorization: "Bearer ${this.authToken}", "media-user-token": "${this.userToken}" }}`
	return this.page.evaluate(`return await fetch("${endpoint}", ${headers}).then(res => res.json())`).then(res => JSON.parse(res)).catch(error => this.request(href, ...q))
}

// get total of a type of media in library
music.getTotal = async function(type) { return this.request("me/library/"+type, "limit=1").then(res => res.meta.total) }

// get all songs from 0 to max (defaults to all)
music.getSongs = async function(max, func) { // passed func is still async for each request
	let requests = []
	const ttl = max? max: await this.getTotal("songs")
	const [ rem, off ] = [ ttl%100, ttl-(ttl%100) ] 
	
	// push all requests (max 100 results per req) 
	func = func ? func : async ( data ) => { return data }
	for (let ofi=0; ofi<off; ofi+=100)
	requests.push(       this.request("me/library/songs", "limit="+100, "offset="+ofi ).then(res => func(res?.data)));
	requests.push( rem ? this.request("me/library/songs", "limit="+rem, "offset="+off ).then(res => func(res?.data)) : null )

	return Promise.all(requests).then(res => res.flat().filter(Boolean))
}

// returns a list of song cids from the users library
music.getSongCids = async function ( max ) {
	return this.getSongs(max, async (songs) => {
		return songs.map(song => song.attributes.playParams?.catalogId).filter(Boolean)
	})
}

// returns a list of artist cids based on the songs in a users library
music.getSongArtists = async function ( max ) {
	return this.getSongCids(max).then( cids => {
		let requests = []
		const ttl = cids.length
		const off = ttl-(ttl%300)
		
		const func = async ( songs ) => { return songs.map(song => song.relationships.artists.data ) } 
		for ( let ofi=0; ofi<off; ofi+=300)
		requests.push(this.request("catalog/us/songs", "includeOnly=artists", "ids="+cids.slice(ofi, ofi+300).join(',')).then(res => func(res?.data)));
		requests.push(this.request("catalog/us/songs", "includeOnly=artists", "ids="+cids.slice(off, ttl+000).join(',')).then(res => func(res?.data)))
		
		return Promise.all(requests).then(res => res.flat(3).filter(Boolean))
	})
}

// returns a list of artist cids based on the songs in a users library
music.getSongArtistCids = async function ( max ) {
	return this.getSongArtists(max)
		.then(artists => artists.map( artist => artist?.id ))
		.then(artists => ([...new Set(artists) ]).sort() )
}

// returns all albums from each artist cid based on songs in a users library
music.getSongArtistsAlbums = async function (max) {
	const overflow = []
	const func = async (res) => { 
		if ( res.errors ) return null;
		if ( res.next ) {
			const [ _, cid, off ] = res.next.match(/artists\/(\d+)\/albums\?offset=(\d+)/)
			console.error("overflow!", cid, off)
			overflow.push( this.request(`catalog/us/artists/${cid}/albums`, `offset=${off}`, "limit=100").then(res => { console.error("overflow resolve"); func(res)}) )
		}

		const albums = res.data
		return albums?.map(album => album.attributes.url)
	}
	return this.getSongArtistCids(max)
			.then(cids => cids.map(cid => this.request(`catalog/us/artists/${cid}/albums`, "limit=100")
			.then(results => func(results)
		)))
			.then(requests => Promise.all(requests)
			.then(results  => Promise.allSettled(overflow)
			.then(over => overflow.concat(results).flat()
		)))
}

await music.init()
