#!/usr/bin/env python3
"""Writes the SideStore / AltStore source for Weather DX: one app, its newest build and where to download it.

usage: source.py VERSION BUILD IPA DOWNLOAD_URL OWNER OUT
"""
import datetime
import hashlib
import json
import os
import sys

version, build, ipa, url, owner, out = sys.argv[1:7]
now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
size = os.path.getsize(ipa)
with open(ipa, "rb") as f:
    digest = hashlib.sha256(f.read()).hexdigest()  # SideStore compares the download with this before it installs it
about = ("Local weather, the best hours for your sports and plans, allergies, rain radar and drone flying conditions with US airspace. "
         "Includes the Weather DX widgets for the Home Screen and Lock Screen, in all of the app's looks.")
where = "Weather DX uses your location to show the weather, radar and flying conditions where you are, in the app and in its widgets."
calendar = "Weather DX reads your calendar to show the forecast next to your plans. Your events stay on this device."
icon = "https://bubbyfishspla.github.io/Weather/icon-512.png"

source = {
    "name": "Weather DX",
    "identifier": "com.weatherdx.source",
    "subtitle": "Weather, radar and drone flying conditions.",
    "iconURL": icon,
    "website": "https://bubbyfishspla.github.io/Weather/",
    "tintColor": "#12468c",
    "apps": [{
        "name": "Weather DX",
        "bundleIdentifier": "com.weatherdx.app",
        "developerName": owner,
        "subtitle": "Weather, radar and drone flying conditions.",
        "localizedDescription": about,
        "iconURL": icon,
        "tintColor": "#12468c",
        "category": "utilities",
        # the newest build, also in the older one-version form that early SideStore and AltStore releases read
        "version": version,
        "versionDate": now,
        "versionDescription": "Build " + build,
        "downloadURL": url,
        "size": size,
        "versions": [{
            "version": version,
            "buildVersion": build,
            "date": now,
            "localizedDescription": "Build " + build,
            "downloadURL": url,
            "size": size,
            "sha256": digest,
            "minOSVersion": "17.0",
        }],
        "appPermissions": {
            "entitlements": ["com.apple.security.application-groups"],  # SideStore refuses an app that asks for more than its source lists
            "privacy": {"NSLocationWhenInUseUsageDescription": where, "NSCalendarsFullAccessUsageDescription": calendar},
        },
    }],
    "news": [],
}

with open(out, "w") as f:
    json.dump(source, f, indent=2)
print("wrote", out, "for", version, "(" + build + ")", "sha256", digest)
