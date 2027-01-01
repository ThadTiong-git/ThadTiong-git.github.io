---
title: 'AirClicker & AirPen'
excerpt: "Two small Bluetooth motion controllers: a finger-worn presentation clicker and a pen for drawing on an on-screen whiteboard.<br/><img src='/images/airclicker-airpen.jpg' alt='AirClicker (left) and AirPen (right) prototypes'>"
collection: portfolio
permalink: /portfolio/airclicker-airpen/
redirect_from:
  - /portfolio/airclicker/
  - /portfolio/airpen/
---

AirClicker and AirPen are two small Bluetooth controllers that turn hand movement into computer input. AirClicker is worn on the finger and changes slides. AirPen has one switch and draws on an on-screen whiteboard.

Both use a Seeed XIAO nRF54LM20A Sense board and a small battery. The computer sees them as standard input devices, so they need no extra driver.

## AirClicker

A double tap or a quick flick of the finger changes the slide.

- **Gestures:** swipes are measured against gravity, so they work with the hand at different angles. They only count after a brief pause, so normal hand movement while talking doesn't change slides.
- **Hardware:** it uses the motion sensor already on the board. A joystick is optional.
- **Connection:** it pairs as a standard Bluetooth keyboard and mouse.

## AirPen

You point at a surface and trace, and hold the switch to draw.

- **Tracking:** it measures how the hand turns, then works out where the pointing line meets the surface.
- **Hardware:** one switch is the only control.
- **Connection:** the computer sees it as a normal mouse.

It runs on the real board. Tracing by hand and battery use are still being tested.

## My part

**Personal projects.** I designed both devices and how they are used, and built the electronics. I also designed the AirClicker ring enclosure and tested AirClicker; I am still testing AirPen. I built the firmware for both with AI coding tools.

## Images

![AirClicker (left) and AirPen (right) prototypes](/images/airclicker-airpen.jpg)

*The prototypes: AirClicker on the left, AirPen on the right.*

![3D model of the AirClicker ring enclosure, from two sides](/images/airclicker-ring-model.png)

*3D model of the AirClicker ring enclosure.*
