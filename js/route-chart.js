/* Interactive route + elevation profile chart, rendered from GPX-derived JSON data. */
export function initRouteChart() {
  // Colors come from the CI tokens in css/variables.css.
  const rootStyle = getComputedStyle(document.documentElement);
  const token = (name) => rootStyle.getPropertyValue(name).trim();
  const lime = token('--lime');
  const white = token('--white');
  const verySteep = token('--slope-very-steep');
  const moderate = token('--slope-moderate');

  const bg = token('--bg');

  // Gradient classes (upper bound in %, exclusive). The slope is averaged over
  // SLOPE_WINDOW_KM so GPS noise between single trackpoints doesn't flicker.
  const slopeClasses = [
    { max: 7, color: token('--slope-flat') },
    { max: 9, color: moderate },
    { max: 11.5, color: lime },
    { max: Infinity, color: verySteep }
  ];
  const SLOPE_WINDOW_KM = 0.2;
  // Size of the runner icon that follows the pointer, in SVG units.
  const HOVER_ICON = 48;
  const slopeClass = (slope) =>
    slopeClasses.findIndex((entry) => slope < entry.max);

  // Label sizes in CSS pixels, independent of how far the SVG is scaled.
  const labelPx = {
    'section-label': 11,
    'axis-label': 12,
    'route-endpoint-label': 13
  };

  const routeDataUrl = 'assets/route/PetzensuperVerticale-detailed.json';

  const routeChart = document.querySelector('#route-chart');
  const profileChart = document.querySelector('#profile-chart');
  const routeLayer = document.querySelector('#route-layer');
  const profileLayer = document.querySelector('#profile-layer');
  const routeInteractionLayer = document.querySelector('#route-interaction-layer');
  const profileInteractionLayer = document.querySelector('#profile-interaction-layer');
  const routeTooltip = document.querySelector('#route-tooltip');
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const routeViewBoxHeight = isMobile ? 660 : 410;

  // On phones the route gets a margin above and below for the endpoint labels.
  routeChart.setAttribute(
    'viewBox',
    isMobile ? `0 -110 1200 ${routeViewBoxHeight + 220}` : `0 0 1200 ${routeViewBoxHeight}`
  );
  if (isMobile) {
    profileChart.setAttribute('viewBox', '0 690 1200 510');
  }

  const routeBox = {
    left: 90,
    top: 60,
    width: 1020,
    height: 437.5
  };

  const profileBox = isMobile
    ? { left: 190, top: 720, right: 1150, bottom: 1110 }
    : { left: 75, top: 450, right: 1125, bottom: 700 };

  const routeSvgPoint = (x, y) => `${x.toFixed(1)},${y.toFixed(1)}`;

  const routeFormatDecimal = (value, digits) =>
    value.toFixed(digits).replace('.', ',');

  const routeFormatInteger = (value) =>
    Math.round(value).toLocaleString('de-DE');

  const routeEl = (name, attrs = {}) => {
    const node = document.createElementNS(
      'http://www.w3.org/2000/svg',
      name
    );

    Object.entries(attrs).forEach(([key, value]) => {
      node.setAttribute(key, value);
    });

    return node;
  };

  const routeCoords = (points) => {
    const lats = points.map((p) => p.lat);
    const lons = points.map((p) => p.lon);

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);

    const rawScale = Math.min(
      routeBox.width / (maxLon - minLon),
      routeBox.height / (maxLat - minLat)
    );

    const rawWidth = (maxLon - minLon) * rawScale;
    const rawHeight = (maxLat - minLat) * rawScale;

    const angle = 513 * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const rawPoints = points.map((p) => ({
      x: (p.lon - minLon) * rawScale,
      y: (maxLat - p.lat) * rawScale
    }));

    const rawCenterX = rawWidth / 2;
    const rawCenterY = rawHeight / 2;

    const rotated = rawPoints.map((p) => ({
      x: cos * (p.x - rawCenterX) - sin * (p.y - rawCenterY),
      y: sin * (p.x - rawCenterX) + cos * (p.y - rawCenterY)
    }));

    const minX = Math.min(...rotated.map((p) => p.x));
    const maxX = Math.max(...rotated.map((p) => p.x));
    const minY = Math.min(...rotated.map((p) => p.y));
    const maxY = Math.max(...rotated.map((p) => p.y));

    const fitScale = Math.min(
      (routeBox.width - 80) / (maxX - minX),
      (routeBox.height - 80) / (maxY - minY)
    );

    const centerX = routeBox.left + routeBox.width / 2;
    const centerY = routeBox.top + routeBox.height / 2;
    const mobileStretch = isMobile ? 1.35 : 1;
    const maxOffset = Math.max(...rotated.map((p) => Math.abs(p.x * fitScale)));
    const maxAllowedOffset = routeBox.width / 2 - 12;
    const stretchFactor = Math.min(mobileStretch, maxAllowedOffset / maxOffset);

    const routePoints = rotated.map((p) => ({
      x: Math.max(
        routeBox.left + 12,
        Math.min(
          centerX + p.x * fitScale * stretchFactor,
          routeBox.left + routeBox.width - 12
        )
      ),
      y: centerY + p.y * fitScale
    }));

    if (!isMobile) {
      return routePoints;
    }

    const routeScale = 1.18 * 1.2 * 1.15;
    const enlargedPoints = routePoints.map((point) => ({
      x: centerX + (point.x - centerX) * routeScale,
      y: centerY + (point.y - centerY) * routeScale
    }));
    const enlargedMinX = Math.min(...enlargedPoints.map((point) => point.x));
    const enlargedMaxX = Math.max(...enlargedPoints.map((point) => point.x));
    const enlargedMinY = Math.min(...enlargedPoints.map((point) => point.y));
    const enlargedMaxY = Math.max(...enlargedPoints.map((point) => point.y));
    const offsetX = enlargedMinX < 12 ? 12 - enlargedMinX : enlargedMaxX > 1188 ? 1188 - enlargedMaxX : 0;
    const offsetY = enlargedMinY < 12 ? 12 - enlargedMinY : enlargedMaxY > routeViewBoxHeight - 12 ? routeViewBoxHeight - 12 - enlargedMaxY : 0;

    return enlargedPoints.map((point) => ({
      x: point.x + offsetX,
      y: point.y + offsetY
    }));
  };

  const profileX = (km, total) =>
    profileBox.left +
    km / total *
    (profileBox.right - profileBox.left);

  const profileY = (elevation) =>
    profileBox.bottom -
    (elevation - 600) / 1200 *
    (profileBox.bottom - profileBox.top);

  const routePathFor = (points) =>
    points.map((p) => routeSvgPoint(p.x, p.y)).join(' ');

  function addRouteText(parent, text, x, y, attrs = {}) {
    const node = routeEl('text', {
      x,
      y,
      ...attrs
    });

    node.textContent = text;
    parent.appendChild(node);

    return node;
  }

  let smoothedSlopes = [];

  function showRouteHover(
    index,
    event,
    data,
    points,
    routePoints,
    profilePoints
  ) {
    const point =
      points[
        Math.min(index, points.length - 1)
      ];

    const slope = smoothedSlopes[
      Math.min(index, smoothedSlopes.length - 1)
    ];

    const routePoint =
      routePoints[
        Math.min(index, routePoints.length - 1)
      ];

    const profilePoint =
      profilePoints[
        Math.min(index, profilePoints.length - 1)
      ];

    const elevationGain =
      data.segments
        .slice(0, index)
        .reduce(
          (total, current) =>
            total + Math.max(0, current.elevationChangeM),
          0
        );

    document
      .querySelectorAll('.route-interactive .hover-line, .route-interactive .hover-icon')
      .forEach((node) => {
        node.style.opacity = '1';
      });

    document
      .querySelector('#profile-hover-line')
      .setAttribute('x1', profilePoint.x);

    document
      .querySelector('#profile-hover-line')
      .setAttribute('y1', profileBox.top);

    document
      .querySelector('#profile-hover-line')
      .setAttribute('x2', profilePoint.x);

    document
      .querySelector('#profile-hover-line')
      .setAttribute('y2', profileBox.bottom);

    document
      .querySelector('#route-hover-icon')
      .setAttribute('x', routePoint.x - HOVER_ICON / 2);

    document
      .querySelector('#route-hover-icon')
      .setAttribute('y', routePoint.y - HOVER_ICON / 2);

    document
      .querySelector('#profile-hover-icon')
      .setAttribute('x', profilePoint.x - HOVER_ICON / 2);

    document
      .querySelector('#profile-hover-icon')
      .setAttribute('y', profilePoint.y - HOVER_ICON / 2);

    routeTooltip.innerHTML =
      `<strong>${routeFormatDecimal(point.distanceKm, 1)} km · ${routeFormatInteger(point.elevationM)} m</strong>` +
      `${routeFormatInteger(elevationGain)} m climbed<br />` +
      `${routeFormatDecimal(slope, 1)} % gradient`;

    routeTooltip.style.opacity = '1';

    if (event.pointerType === 'touch') {
      routeTooltip.style.transform = 'none';
      const tooltipRect = routeTooltip.getBoundingClientRect();
      const edgePadding = 8;
      const touchGap = 25;
      const maxLeft = window.innerWidth - tooltipRect.width - edgePadding;
      const left = Math.max(
        edgePadding,
        Math.min(event.clientX - tooltipRect.width / 2, maxLeft)
      );
      let top = event.clientY - tooltipRect.height - touchGap;

      if (top < edgePadding) {
        top = event.clientY + touchGap;
      }

      top = Math.max(
        edgePadding,
        Math.min(top, window.innerHeight - tooltipRect.height - edgePadding)
      );

      routeTooltip.style.left = `${left}px`;
      routeTooltip.style.top = `${top}px`;
      return;
    }

    routeTooltip.style.transform = '';

    const left = Math.min(
      event.clientX + 12,
      window.innerWidth - routeTooltip.offsetWidth - 20
    );

    const top = Math.min(
      event.clientY + 12,
      window.innerHeight - routeTooltip.offsetHeight - 20
    );

    routeTooltip.style.left =
      `${Math.max(8, left)}px`;

    routeTooltip.style.top =
      `${Math.max(8, top)}px`;
  }

  fetch(routeDataUrl)
    .then((response) => response.json())
    .then((data) => {
      const points = data.points;

      const routePoints = routeCoords(points);

      const profilePoints = points.map((p) => ({
        x: profileX(
          p.distanceKm,
          data.stats.distanceKm
        ),
        y: profileY(p.elevationM)
      }));

      // Index of the first point at or beyond the given distance.
      const indexAtKm = (km) => {
        let low = 0;
        let high = points.length - 1;
        while (low < high) {
          const mid = (low + high) >> 1;
          if (points[mid].distanceKm < km) low = mid + 1;
          else high = mid;
        }
        return low;
      };

      smoothedSlopes = data.segments.map((segment, index) => {
        const midKm = (points[index].distanceKm + points[index + 1].distanceKm) / 2;
        const from = indexAtKm(Math.max(0, midKm - SLOPE_WINDOW_KM / 2));
        const to = indexAtKm(midKm + SLOPE_WINDOW_KM / 2);
        const distanceM = (points[to].distanceKm - points[from].distanceKm) * 1000;
        return distanceM > 0
          ? (points[to].elevationM - points[from].elevationM) / distanceM * 100
          : 0;
      });

      // Consecutive segments of the same class are drawn as one shape.
      const runs = [];
      smoothedSlopes.forEach((slope, index) => {
        const cls = Math.max(0, slopeClass(slope));
        const last = runs.at(-1);
        if (last && last.cls === cls) last.end = index;
        else runs.push({ cls, start: index, end: index });
      });

      routeLayer.appendChild(
        routeEl('polyline', {
          points: routePathFor(routePoints),
          class: 'route-base'
        })
      );

      runs.forEach((run) => {
        routeLayer.appendChild(
          routeEl('polyline', {
            points: routePathFor(routePoints.slice(run.start, run.end + 2)),
            stroke: slopeClasses[run.cls].color,
            class: 'route-segment'
          })
        );
      });

      const labelAway = (point, neighbor) => {
        const dx = point.x - neighbor.x;
        const dy = point.y - neighbor.y;
        const length = Math.max(
          1,
          Math.hypot(dx, dy)
        );

        return {
          x: point.x + dx / length * 35,
          y: point.y + dy / length * 35
        };
      };

      const startLabel =
        labelAway(routePoints[0], routePoints[1]);

      const finishPoint =
        routePoints.at(-1);

      const finishLabel = {
        x: Math.min(
          finishPoint.x + 42,
          1115
        ),
        y: finishPoint.y + 6
      };


      addRouteText(
        routeLayer,
        'START / 653 M',
        startLabel.x,
        startLabel.y,
        {
          class: 'route-endpoint-label',
          id: 'route-start-label',
          fill: lime,
          'font-weight': '400',
          'text-anchor': 'middle'
        }
      );

      addRouteText(
        routeLayer,
        'FINISH / 1.707 M',
        finishLabel.x,
        finishLabel.y,
        {
          class: 'route-endpoint-label',
          id: 'route-finish-label',
          fill: verySteep,
          'font-weight': '400',
          'text-anchor': 'start'
        }
      );

      routeLayer.appendChild(
        routeEl('circle', {
          cx: routePoints[0].x,
          cy: routePoints[0].y,
          r: 7,
          fill: bg,
          stroke: lime,
          'stroke-width': 3
        })
      );

      routeLayer.appendChild(
        routeEl('circle', {
          cx: routePoints.at(-1).x,
          cy: routePoints.at(-1).y,
          r: 7,
          fill: bg,
          stroke: verySteep,
          'stroke-width': 3
        })
      );

      const compass = routeEl('g', {
        id: 'compass'
      });

      compass.appendChild(
        routeEl('circle', {
          cx: 1060,
          cy: 125,
          r: 28,
          fill: bg,
          'fill-opacity': '.9',
          stroke: lime,
          'stroke-width': 2
        })
      );

      compass.appendChild(
        routeEl('path', {
          d: 'M1060 143V107M1060 107L1052 121H1068Z',
          fill: lime
        })
      );

      addRouteText(
        compass,
        'N',
        1060,
        92,
        {
          fill: moderate,
          'text-anchor': 'middle',
          'font-weight': '700'
        }
      );

      // The compass only crowds the narrow phone layout.
      if (!isMobile) {
        routeLayer.appendChild(compass);
      }


      const elevationLabelX = profileBox.left - 14;
      const distanceLabelY = isMobile ? 1170 : 730;

      const elevationTicks = isMobile ? [1000, 1500] : [750, 1000, 1250, 1500, 1750];

      elevationTicks.forEach((elevation) => {
        const y = profileY(elevation);

        profileLayer.appendChild(
          routeEl('line', {
            x1: profileBox.left,
            y1: y,
            x2: profileBox.right,
            y2: y,
            class: 'grid-line'
          })
        );

        addRouteText(
          profileLayer,
          `${routeFormatInteger(elevation)} m`,
          elevationLabelX,
          y + 4,
          {
            class: 'axis-label',
            'text-anchor': 'end'
          }
        );
      });

      runs.forEach((run) => {
        const top = profilePoints.slice(run.start, run.end + 2);
        profileLayer.appendChild(
          routeEl('polygon', {
            points:
              routePathFor(top) +
              ` ${top.at(-1).x},${profileBox.bottom} ${top[0].x},${profileBox.bottom}`,
            fill: slopeClasses[run.cls].color,
            class: 'profile-fill'
          })
        );
      });

      profileLayer.appendChild(
        routeEl('polyline', {
          points: routePathFor(profilePoints),
          stroke: white,
          class: 'profile-segment'
        })
      );

      // Resting marker that hints at the interactive tooltip; removed on first use.
      const hintIndex = indexAtKm(3.2);
      const hintPoint = profilePoints[hintIndex];
      const hint = routeEl('g', { class: 'profile-hint', 'aria-hidden': 'true' });
      hint.append(
        routeEl('line', {
          x1: hintPoint.x,
          y1: profileBox.top,
          x2: hintPoint.x,
          y2: profileBox.bottom,
          class: 'profile-hint-line'
        }),
        routeEl('circle', { cx: hintPoint.x, cy: hintPoint.y, r: 30, class: 'profile-hint-pulse' }),
        routeEl('image', {
          href: 'assets/logos/sv_mini_ohne_text-neon.svg',
          x: hintPoint.x - HOVER_ICON / 2,
          y: hintPoint.y - HOVER_ICON / 2,
          width: HOVER_ICON,
          height: HOVER_ICON,
          class: 'profile-hint-icon'
        })
      );
      profileLayer.appendChild(hint);

      const routePanel = routeChart.closest('.route-panel');
      const markExplored = () => {
        hint.remove();
        routePanel?.classList.add('is-explored');
      };

      const totalKm = data.stats.distanceKm;
      const kmTicks = isMobile ? [0, 5] : [0, 2, 4, 6, 8];

      kmTicks.forEach((km) => {
        addRouteText(
          profileLayer,
          `${km} km`,
          profileX(km, totalKm),
          distanceLabelY,
          {
            class: 'axis-label',
            'text-anchor': km === 0 ? 'start' : 'middle'
          }
        );
      });

      addRouteText(
        profileLayer,
        `${routeFormatDecimal(totalKm, 1)} km`,
        profileBox.right,
        distanceLabelY,
        {
          class: 'axis-label',
          'text-anchor': 'end'
        }
      );

      // Keep SVG labels at a readable pixel size, then keep the endpoint
      // labels inside the chart.
      const fitLabels = () => {
        [routeChart, profileChart].forEach((chart) => {
          const scale = chart.getBoundingClientRect().width / 1200;
          if (!scale) return;
          chart.querySelectorAll('text').forEach((node) => {
            const px = labelPx[node.getAttribute('class')] || 12;
            node.style.fontSize = `${px / scale}px`;
          });
        });

        const finish = document.querySelector('#route-finish-label');
        finish.setAttribute('x', finishLabel.x);
        finish.setAttribute('y', finishLabel.y);
        finish.setAttribute('text-anchor', 'start');
        if (isMobile) {
          // Above the finish point, in the free margin.
          finish.setAttribute('x', finishPoint.x);
          finish.setAttribute('y', finishPoint.y - 34);
          finish.setAttribute('text-anchor', 'middle');
          const fbox = finish.getBBox();
          const fshift = Math.max(10 - fbox.x, Math.min(0, 1190 - (fbox.x + fbox.width)));
          finish.setAttribute('x', finishPoint.x + fshift);
        } else if (finish.getBBox().x + finish.getBBox().width > 1190) {
          finish.setAttribute('x', finishPoint.x - 24);
          finish.setAttribute('text-anchor', 'end');
        }

        const start = document.querySelector('#route-start-label');
        const startPoint = routePoints[0];
        start.setAttribute('x', startLabel.x);
        start.setAttribute('y', startLabel.y);
        let box = start.getBBox();

        // On narrow screens the big label would sit on the route: put it under the start point.
        if (isMobile) {
          start.setAttribute('x', startPoint.x);
          start.setAttribute('text-anchor', 'middle');
          start.setAttribute('y', startPoint.y + box.height + 22);
          box = start.getBBox();
        }

        const shift = Math.max(10 - box.x, Math.min(0, 1190 - (box.x + box.width)));
        start.setAttribute('x', +start.getAttribute('x') + shift);
      };

      fitLabels();
      let fitFrame = 0;
      window.addEventListener('resize', () => {
        cancelAnimationFrame(fitFrame);
        fitFrame = requestAnimationFrame(fitLabels);
      });

      const routeInteraction = routeEl(
        'polyline',
        {
          points: routePathFor(routePoints),
          fill: 'none',
          stroke: 'transparent',
          'stroke-width': 32,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        }
      );

      const profileInteraction = routeEl(
        'rect',
        {
          x: profileBox.left,
          y: profileBox.top,
          width: profileBox.right - profileBox.left,
          height: profileBox.bottom - profileBox.top,
          fill: 'transparent'
        }
      );

      routeInteractionLayer.append(routeInteraction);
      profileInteractionLayer.append(profileInteraction);

      const profileHoverLine = routeEl(
        'line',
        {
          id: 'profile-hover-line',
          class: 'hover-line'
        }
      );

      const routeHoverIcon = routeEl(
        'image',
        {
          id: 'route-hover-icon',
          href: 'assets/logos/sv_mini_ohne_text-neon.svg',
          x: routePoints[0].x - HOVER_ICON / 2,
          y: routePoints[0].y - HOVER_ICON / 2,
          width: HOVER_ICON,
          height: HOVER_ICON,
          class: 'hover-icon'
        }
      );

      const profileHoverIcon = routeEl(
        'image',
        {
          id: 'profile-hover-icon',
          href: 'assets/logos/sv_mini_ohne_text-neon.svg',
          x: profilePoints[0].x - HOVER_ICON / 2,
          y: profilePoints[0].y - HOVER_ICON / 2,
          width: HOVER_ICON,
          height: HOVER_ICON,
          class: 'hover-icon'
        }
      );

      routeInteractionLayer.append(routeHoverIcon);
      profileInteractionLayer.append(
        profileHoverLine,
        profileHoverIcon
      );

      const nearestPoint = (event, source) => {
        const chart = source === 'profile' ? profileChart : routeChart;
        const rect = chart.getBoundingClientRect();

        const x =
          (event.clientX - rect.left) *
          1200 /
          rect.width;

        if (source === 'profile') {
          let index = Math.round(
            (x - profileBox.left) /
            (profileBox.right - profileBox.left) *
            (points.length - 1)
          );

          return Math.max(
            0,
            Math.min(
              points.length - 1,
              index
            )
          );
        }

        const y =
          (event.clientY - rect.top) *
          routeViewBoxHeight /
          rect.height;

        let best = 0;
        let distance = Infinity;

        routePoints.forEach((point, index) => {
          const current = Math.hypot(
            point.x - x,
            point.y - y
          );

          if (current < distance) {
            distance = current;
            best = index;
          }
        });

        return best;
      };

      const hover = (event, source) => {
        // A finger that only scrolls past the chart should not hide the hint.
        if (event.pointerType !== 'touch') {
          markExplored();
        }
        if (event.pointerType !== 'touch') {
          touchTooltipPinned = false;
        }

        showRouteHover(
          nearestPoint(event, source),
          event,
          data,
          points,
          routePoints,
          profilePoints
        );
      };

      let activeTouchPointerId = null;
      let touchTooltipPinned = false;

      const hideTooltip = () => {
        routeTooltip.style.opacity = '0';

        document
          .querySelectorAll(
            '.route-interactive .hover-line, .route-interactive .hover-icon'
          )
          .forEach((node) => {
            node.style.opacity = '0';
          });
      };

      // A vertical swipe hands the gesture to page scrolling.
      const cancelTouch = () => {
        activeTouchPointerId = null;
        touchTooltipPinned = false;
        hideTooltip();
      };

      const leave = (event) => {
        if (event.pointerType === 'touch' || touchTooltipPinned) {
          return;
        }

        hideTooltip();
      };

      window.addEventListener('scroll', () => {
        if (!touchTooltipPinned) {
          return;
        }

        touchTooltipPinned = false;
        hideTooltip();
      }, { passive: true });

      routeInteraction.addEventListener(
        'pointerdown',
        (event) => {
          if (event.pointerType === 'touch') {
            activeTouchPointerId = event.pointerId;
            touchTooltipPinned = false;
          }

          event.preventDefault();
          routeInteraction.setPointerCapture?.(
            event.pointerId
          );
          hover(event, 'route');
        }
      );

      routeInteraction.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType !== 'touch' || event.pointerId === activeTouchPointerId) {
            hover(event, 'route');
          }
        }
      );

      routeInteraction.addEventListener(
        'pointerup',
        (event) => {
          if (event.pointerType === 'touch' && event.pointerId === activeTouchPointerId) {
            hover(event, 'route');
            touchTooltipPinned = true;
            activeTouchPointerId = null;
            markExplored();
          }

          routeInteraction.releasePointerCapture?.(
            event.pointerId
          );
        }
      );

      routeInteraction.addEventListener(
        'pointerleave',
        leave
      );

      routeInteraction.addEventListener('pointercancel', cancelTouch);

      profileInteraction.addEventListener(
        'pointerdown',
        (event) => {
          if (event.pointerType === 'touch') {
            activeTouchPointerId = event.pointerId;
            touchTooltipPinned = false;
          }

          event.preventDefault();
          profileInteraction.setPointerCapture?.(
            event.pointerId
          );
          hover(event, 'profile');
        }
      );

      profileInteraction.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType !== 'touch' || event.pointerId === activeTouchPointerId) {
            hover(event, 'profile');
          }
        }
      );

      profileInteraction.addEventListener(
        'pointerup',
        (event) => {
          if (event.pointerType === 'touch' && event.pointerId === activeTouchPointerId) {
            hover(event, 'profile');
            touchTooltipPinned = true;
            activeTouchPointerId = null;
            markExplored();
          }

          profileInteraction.releasePointerCapture?.(
            event.pointerId
          );
        }
      );

      profileInteraction.addEventListener(
        'pointerleave',
        leave
      );

      profileInteraction.addEventListener('pointercancel', cancelTouch);
    })
    .catch(() => {
      addRouteText(
        routeInteractionLayer,
        'Route data unavailable',
        75,
        100,
        {
          fill: verySteep
        }
      );
    });
}
