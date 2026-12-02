let music = {}

music.page = new Page()

music.origin  =  "music.apple.com",
music.apibase =  "api.music.apple.com/v1",

// goto correct origin so we can send requests
await music.page.goto(music.origin) 

// load cached user and auth tokens (dumps authToken to console if not exported ) ( see entry.sh )
music.userToken = await music.page.evaluate(`return "$LP_USERTOKEN"`)
music.authToken = await music.page.evaluate(`return "$LP_AUTHTOKEN"`)
if ( music.authToken == "\$LP_AUTHTOKEN" ) console.log(await music.page.evaluate(`new URLSearchParams(new URL(document.body.querySelector("iframe").src).search).get("devToken")`));

// send an async request to the apple music api 
music.request = async function (href, ...q) {
	const endpoint = `https://${music.apibase}/${href}?${encodeURI(q.join("&"))}`
	const headers  = `{ headers: { accept: '*/*', authorization: "Bearer ${music.authToken}", "media-user-token": "${music.userToken}" }}`
	return music.page.evaluate(`return await fetch("${endpoint}", ${headers}).then(res => res.json())`).then(res => JSON.parse(res))
}

// functions to interact with the users library
music.library = {}

// get total of a type of media in library
music.library.getTotal = async function(type) {
	return music.request("me/library/"+type, "limit=1").then(res => res.meta.total)
}

// get all albums from 0 to max (defaults to all)
music.library.getAlbums = async function(max) {
	// get loop values (total, remainder, offset )
	const ttl = max ? max : await music.library.getTotal("albums")
	const rem = ttl % 100
	const off = ttl - rem

	// push all requests asyncly (100 results max per request)
	let requests = []; for (let ofi=0; ofi<ttl-rem; ofi+=100)
	requests.push( music.request("me/library/albums", "includeOnly=catalog,artists", "limit="+100, "offset="+ofi ));
	requests.push( music.request("me/library/albums", "includeOnly=catalog,artists", "limit="+rem, "offset="+off ))

	// extract and recontruct relavent fields asyncly 
	return Promise.all(requests).then(resolves => resolves.map(promise => promise.data).flat().map(album => {
		if (!album) return undefined;

		let cdata  = album.relationships.catalog.data[0]
		let adata  = album.relationships.artists.data[0]
		let acdata = adata.relationships.catalog.data[0]

		return {
			name: album.attributes.name,
			lid: album.id,
			cid: cdata?.id,
			upc: cdata?.attributes.upc,
			url: cdata?.attributes.url,

			artist: {
				name: acdata?.attributes.name,
				lid: adata?.id,
				url: acdata?.attributes.url,
				cid: acdata?.id
			}
		}
	}))
}

// get all songs from 0 to max (defaults to all)
music.library.getSongs = async function(max) {
	// get loop values (total, remainder, offset )
	const ttl = max ? max : await music.library.getTotal("songs")
	const rem = ttl % 100
	const off = ttl - rem

	// push all requests asyncly (100 results max per request)
	let requests = []; for (let ofi=0; ofi<ttl-rem; ofi+=100)
	requests.push( music.request("me/library/songs", "includeOnly=catalog,artists", "limit="+100, "offset="+ofi ));
	requests.push( music.request("me/library/songs", "includeOnly=catalog,artists", "limit="+rem, "offset="+off ))

	// extract and recontruct relavent fields asyncly 
	return Promise.all(requests).then(resolves => resolves.map(promise => promise.data).flat().map(song => {
		if (!song) return;
		
		let cdata  = song.relationships.catalog.data[0]
		let adata  = song.relationships.artists.data[0]?.relationships.catalog.data[0]

		if (!adata) adata = { attributes: { name: "Various Artists", url: cdata?.attributes.url.split('?')[0] }}

		return {
			name: song.attributes.name,
			lid: song.id,
			cid: cdata?.id,
			isrc: cdata?.attributes.isrc,
			artist: {
				name: adata?.attributes.name,
				url:  adata?.attributes.url
			}
		}
	}))
}
