---
version: alpha
name: FloodVision AI
description: Thai-language traffic control prototype for the AI and Robotic Hackathon.
colors:
  primary: "#1D55E8"
  background: "#F8FAFC"
  surface: "#FFFFFF"
  border: "#E2E8F0"
  text: "#12203A"
  muted: "#52627A"
  success: "#16A34A"
  warning: "#EA580C"
  danger: "#DC2626"
typography:
  sans:
    fontFamily: "Inter, Noto Sans Thai, Leelawadee UI, system-ui, sans-serif"
rounded:
  md: "0.625rem"
  lg: "0.875rem"
spacing:
  section-gap: "1rem"
  page-max: "89rem"
components:
  button: {}
  card: {}
  select: {}
---

# FloodVision AI Design System

## Overview

A Bangkok traffic control console built for quick reading on a projector, with a phone view for the corresponding driver alert. A side-on CCTV view shows both wheels, and the cyan waterline rises with the simulated lane depth. The yellow detection box ends at the waterline to mark the exposed portion of the front tire. Thai is the interface language. Camera codes and telemetry units retain their technical notation.

The product brief owns the risk thresholds and tones. The application stylesheet owns runtime visual tokens and mirrors the named palette here. Camera lane fills use the same risk values in canvas.

## Colors

Cool light surfaces, navy text and cobalt actions surround the dark camera feed. Green, orange and red are reserved for traffic assessments. A visible text label accompanies each assessment.

## Typography

Use Inter for Latin and Noto Sans Thai for Thai, with Leelawadee UI and system fallbacks. Use tabular digits for depths, times and camera telemetry.

## Layout

Direct attention from the camera and depth to lane and vehicle decisions. Keep the scenario controls above both views and use the same data source for all status cards. Collapse the columns when the detail rail runs out of room. Keep the phone frame within the viewport.

## Elevation & Depth

Use fine borders on panels and elevation on feedback overlays and the selected view control.

## Shapes

Use restrained rounded rectangles for panels and buttons, and compact pills for statuses.

## Components

The camera picker is a native platform single-select. The map pins offer the equivalent action through named buttons. Shared visible focus rings and the same pressed state apply to map, view and scenario controls. Upload errors appear beside the camera. Simulated dispatch uses a live-region toast and a persistent log. Reduced motion holds vehicles in place and limits camera updates to changes in state.
