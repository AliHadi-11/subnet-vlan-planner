# Subnet & VLAN Planner

**[Open the live demo](https://alihadi-11.github.io/subnet-vlan-planner/)**
Plan IPv4 subnets and check address overlap without connecting to a network. This lightweight tool is for learning and preparing address plans, not discovering devices or changing live network settings.

## Try it
Download this repository and open **index.html** in a modern browser. No dependency installation, account or server is required.

1. Add a VLAN ID, a short label and an IPv4 CIDR, or click **Load example** for fictional data.
2. Review the canonical subnet, netmask, usable host range, broadcast address and host count.
3. Review flagged overlaps and repeated VLAN IDs; export a local JSON copy if useful.

CIDRs containing host bits are normalized and marked. /31 is treated as a point-to-point range and /32 as a single host route; neither has a separate broadcast address in this planner. The tool intentionally has no IPv6 support, scanning, configuration generation, network requests, tracking or automatic storage. Any exported plan can reveal network structure: keep real plans private and use invented ranges in screenshots and issues.

## Develop
Run the dependency-free tests with **node --test** (Node.js 18+), then try **Load example**, a sample input such as `10.1.0.7/24`, and the JSON export in a browser. The HTML policy uses a hash for each inline style/script; if editing these, recompute the SHA-256 base64 hashes over the exact text between the opening and closing tags and update the Content Security Policy meta value.

See [CONTRIBUTING.md](CONTRIBUTING.md) for reporting issues and contributing.
