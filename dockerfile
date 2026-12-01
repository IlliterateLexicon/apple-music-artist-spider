from lightpanda/browser:latest as copy 

workdir /copy/bin
workdir /bin
run cp tini lightpanda /copy/bin/

workdir /copy/etc/ssl/certs/
workdir /etc/ssl/certs/
run cp ca-certificates.crt /copy/etc/ssl/certs

from busybox:glibc as final 
copy --from=copy /copy /
workdir /root
entrypoint ["tini", "--"]
cmd [ "sh", "entry.sh" ]
