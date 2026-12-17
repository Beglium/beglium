# The Hat register (Hoedenregister · Registre des chapeaux · Hutregister)

Every Begl number that was ever given out, in `hats.csv`. Published every night from
https://beglium.be/api/register by `.github/workflows/register.yml`. The git history of this
folder keeps every version. Check it in your browser at https://beglium.be/nl/register/.

## What is in it

One line per event, in order:

```
seq,day,nr,event,key,prev,hash
```

- `day`: the date (UTC), no time of day.
- `event`: `hat` (a hat was placed), `key` (a key was linked to an existing hat) or `removed`.
- `key`: the hat's public key (ECDSA P-256, raw point, base64url). Empty if it has none yet.
- `prev`: the `hash` of the line before (64 zeros for the first line).
- `hash`: SHA-256 (hex) of `seq,day,nr,event,key,prev`.

No role, region, name, time of day or IP address. Lines are never changed or deleted. A removed
hat stays as `removed`, so a number is never given out twice. The nightly job refuses to publish
if an existing line changed.

The register started on 17 December 2026. The hats that existed then were numbered 1 to 8 in the
order they were placed (numbers of two hats removed before that day were closed up).

## Check the chain yourself

```python
import hashlib
prev = '0' * 64
for line in open('hats.csv').read().split('\n')[1:]:
    if not line: continue
    *body, p, h = line.split(',')
    assert p == prev and hashlib.sha256(','.join(body + [p]).encode()).hexdigest() == h, line
    prev = h
print('chain ok')
```

## Proof of a number

The browser that placed a hat holds the secret half of its key. It can sign a text; the proof is

```
nr: 7
text: <the signed text>
sig: <ECDSA P-256 / SHA-256 signature, IEEE P1363 (r||s), base64url>
```

over the bytes of `beglium-proof:v1\n<nr>\n<text>`. Verify it against the first key of that
number in `hats.csv` (and check the number was not removed).

A proof shows that someone holds the key of that hat. It does not show that a person has only one hat.

## Timestamps

`stamps/<day>.ots` is an [OpenTimestamps](https://opentimestamps.org) proof for `hats.csv` as
committed that day. Check out that commit and run `ots verify -f hats.csv stamps/<day>.ots`.
