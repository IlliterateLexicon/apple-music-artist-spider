# cache userToken and authToken
[ -d .cache ] || mkdir .cache && cd .cache

# remove empty caches
[ ! -s userToken.data ] && [ -f userToken.data ] && rm userToken.data 
[ ! -s authToken.data ] && [ -f authToken.data ] && rm authToken.data 

# cache usertoken if passed, error otherwise
[ -z $userToken ] || echo -en "$userToken" > userToken.data
[ ! -f userToken.data ] && echo -en "\033[91m\033[1mError:\033[0m you need to pass a userToken !!! \033[90m(ie. userToken=asdf123 docker compose up --build)\033[0m" && exit 1

# cache or scrape authtoken
[ ! -f authToken.data ] && ( lightpanda run --load-resources iframe ../music.js > authToken.data )
[ ! -f authToken.data ] && echo -en "\033[91m\033[1mError:\033[0m failed to scrape authToken !!! \033[90m(ps. can be manually extracted from the iframe element on music.apple.com)\033[0m"

export LP_USERTOKEN=$(cat userToken.data)
export LP_AUTHTOKEN=$(cat authToken.data)

# output and watch
cd /root
[ -f .cache/artist.data ] || touch .cache/artist.data

while [ true ]; do
	[ -f .cache/temp.data ] && rm .cache/temp.data
	echo "updateing data..."
	cat ./music.js ./spidr.js | lightpanda run - > .cache/temp.data
	if [  $(diff -s .cache/artist.data  .cache/temp.data) ]; then
		echo "files are the same"
	else 
		echo "files are differnt"
	fi
	echo "sleep 30"
	sleep 30
done
