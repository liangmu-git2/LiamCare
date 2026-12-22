FROM snapcore/snapcraft:latest
RUN mkdir /liamcare
WORKDIR /liamcare
ADD . /liamcare
