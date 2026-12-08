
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
	export LP_SYNCTIME=$(( $(date +%s) + $delay )) # enough time to start the lightpanda process
	export LP_LOOPTIME=$loop # the ttl time of the loop

cd /root

printf "sh: [sync%+i] init\n" $(($(date +%s)-$LP_SYNCTIME))
( cat ./music.js ./spidr.js | lightpanda run - >> .cache/output.data ) &

# block till sync time
while [ $LP_SYNCTIME -ne $(date +%s) ]; do true; done

# synced loop ? 
while [ true ]; do
	cd /root/
	printf "sh: [sync%+i] sync\n" $(($(date +%s)-$LP_SYNCTIME))

	# start timer in background, wait 3/4 of loop (allowing js to write)
	( sleep $LP_LOOPTIME ) &
	sleep $((($LP_LOOPTIME/4)*3))

	# write data, remove non unique artists
	cd /root/.cache
	cat artists.data output.data | sort -u > artists.data
	echo -en > output.data
	#echo "unique artists: $(cat artists.data | wc -l)"

	# trigger download if necccary
	echo "sh: [t+$(($(date +%s)-$LP_SYNCTIME))] read data. waiting for sync."
	wait $!
done
