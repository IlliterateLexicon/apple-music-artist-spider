# cache and export userToken and authToken
	[ -d .cache ] || mkdir .cache && cd .cache

	# create artist file
	[ ! -f artists.data ] && echo -en > artists.data

	# remove empty caches
	[ ! -s userToken.data ] && [ -f userToken.data ] && rm userToken.data 
	[ ! -s authToken.data ] && [ -f authToken.data ] && rm authToken.data 

	# cache usertoken if passed, error otherwise
	[ -z $userToken ] || echo -en "$userToken" > userToken.data
	[ ! -f userToken.data ] && echo -en "\033[91m\033[1mError:\033[0m you need to pass a userToken !!! \033[90m(ie. userToken=asdf123 docker compose up --build)\033[0m" && exit 1

	# cache or scrape authtoken
	[ ! -f authToken.data ] && ( lightpanda run --load-resources iframe ../music.js > authToken.data )
	[ ! -f authToken.data ] && echo -en "\033[91m\033[1mError:\033[0m failed to scrape authToken !!! \033[90m(ps. can be manually extracted from the iframe element on music.apple.com)\033[0m"

	# clear output cache
	[ -f output.data ] && rm output.data; touch output.data

	export LP_USERTOKEN=$(cat userToken.data)
	export LP_AUTHTOKEN=$(cat authToken.data)
	export LP_SYNCTIME=$(( $(date +%s) + 5 )) # must be long enough for js to start the first time 

cd /root

echo "sync time is in 5 seconds..."
( cat ./music.js ./spidr.js | lightpanda run - >> .cache/output.data ) &

# block till sync time
while [ $LP_SYNCTIME -ne $(date +%s) ]; do true; done

# synced loop ? 
while [ true ]; do
	cd /root/
	echo "sh: sync t+$(($(date +%s)-$LP_SYNCTIME))"

	# start timer in background, wait 3/4 of loop (allowing js to write)
	( sleep 20 ) &
	sleep 15 # wait 

	# write data, remove non unique artists
	cd /root/.cache
	cat artists.data output.data | sort -u > artists.data
	echo -en > output.data
	echo "unique artists: $(cat artists.data | wc -l)"

	# trigger download if necccary
	echo "sh: data consumed, waiting for sync..."
	wait $!
done
