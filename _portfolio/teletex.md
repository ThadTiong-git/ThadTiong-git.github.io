---
title: 'TeleTex'
excerpt: "A system that captures a textile's texture with a phone and lets someone elsewhere see and feel it.<br/><img src='/images/teletex-full-system.jpg' alt='TeleTex system: the capture, compute and cast subsystems'>"
collection: portfolio
permalink: /portfolio/teletex/
---

TeleTex is a low-cost system for inspecting textiles remotely. It captures a surface's texture with a smartphone, turns it into a digital version, and lets someone elsewhere see and feel it.

Checking surface texture usually means touching the sample in person, and existing tactile tools are costly lab equipment. TeleTex is designed to bring the sense of touch to remote inspection.

## How it works

- **Capture:** a visuotactile sensor attaches to a smartphone. Its soft gelatin skin and RGB lights record the surface texture through the TeleTex Capture app.
- **Compute:** an AI model (a nested U-Net with a ResNet34 encoder) combines the tactile and visual data into a roughness map, which is used to build a digital twin of the fabric.
- **Cast:** a haptic glove or mouse with tactile pin arrays reproduces the texture on the fingertips, while the TeleTex Cast app shows the fabric in augmented reality.

## My part

**Project lead.** I worked on the attachment hardware, testing and the patent work.

## Patent

**External Visuotactile Sensing Module, Smartphone Visuotactile Sensing System and Visuotactile Sensing Method** (unofficial translation), Taiwan patent application, approved October 2026. I am an inventor. The application covers the smartphone sensor. The certificate is pending.

## Images

![TeleTex system: the capture, compute and cast subsystems](/images/teletex-full-system.jpg)
