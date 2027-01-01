---
title: 'Magnified Touch'
excerpt: "Motion magnification that helps a tactile sensor tell force levels apart.<br/><img src='/images/magnified-touch-overview.jpg' alt='Magnified Touch: the magnification methods compared, with classification results'>"
collection: portfolio
permalink: /portfolio/magnified-touch/
---

Magnified Touch is a motion-magnification framework for OmniSense v2 data. It compares seven ways of preparing tactile video, including raw video, across 8 force levels and 10 slip speeds.

## Results

The best method, dense optical flow, raised the force-classification score (macro F1) of a small neural network from 0.637 to 0.695. A larger network scored at least 0.98 with every method, so magnification helps most when computing power is limited.

## My part

**Project lead.** I worked on the magnification method, data collection and testing, wrote the extended abstract, and presented the live demo at AsiaHaptics 2026. Jeremy Sean Tan did the force-level classification.

## Papers

- [Magnified Touch: A Motion Magnification Framework for Enhancing Visuotactile Data](/publication/2026-11-17-magnified-touch), 2026

## Images

![Magnified Touch: the magnification methods compared, with classification results](/images/magnified-touch-overview.jpg)

![Test stand used to collect the Magnified Touch data](/images/magnified-touch-setup.png)
