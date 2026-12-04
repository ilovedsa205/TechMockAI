# Go toolchain with the standard-library build cache already filled, so a submission compiles in about a second
# instead of rebuilding the standard library (no network is available while candidate code compiles).
FROM golang:1.23-alpine
ENV GOCACHE=/gocache GOFLAGS=-buildvcs=false CGO_ENABLED=0
RUN printf 'package main\nimport ("bufio";"fmt";"os";"sort";"strings";"strconv";"math";"bytes";"container/heap";"container/list";"unicode";"slices";"maps")\nfunc main(){_=bufio.NewReader;_=fmt.Sprint;_=os.Stdin;_=sort.Ints;_=strings.Join;_=strconv.Itoa;_=math.Abs;_=bytes.NewBuffer;_=heap.Init;_=list.New;_=unicode.IsDigit;_=slices.Sort[[]int];_=maps.Keys[map[int]int]}\n' > /tmp/warm.go && go build -o /dev/null /tmp/warm.go && chmod -R a+rX /gocache && rm /tmp/warm.go
