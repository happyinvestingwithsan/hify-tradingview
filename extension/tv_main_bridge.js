/**
 * HIFY Nexus Pro — TradingView MAIN-World Drawing Capture Bridge (Step 1)
 * Runs in the page's MAIN world to read real LineTool / LineDataSource entities
 * directly from TradingView's chart model (never DOM UI/sidebar scraping).
 */
(function () {
    const EXCLUDED_SOURCE_PATTERN = /^(MainSeries|BarSet|Study|Sessions|Watermark|PriceScale|TimeScale|Overlay)/i;

    /**
     * Safely reads a property or invokes a zero-arg getter method on a TradingView model object.
     */
    function valOf(obj, prop) {
        if (!obj) return undefined;
        let v;
        try {
            v = obj[prop];
        } catch (e) {
            return undefined;
        }
        if (typeof v === 'function') {
            try {
                return v.call(obj);
            } catch (e) {
                return undefined;
            }
        }
        return v;
    }

    function unwrapWatched(v) {
        if (v && typeof v === 'object' && typeof v.value === 'function' && typeof v.subscribe === 'function') {
            try { return v.value(); } catch (e) { return undefined; }
        }
        return v;
    }

    function toArray(val) {
        const unwrapped = unwrapWatched(val);
        if (!unwrapped) return [];
        if (Array.isArray(unwrapped)) return unwrapped;
        if (typeof unwrapped[Symbol.iterator] === 'function') {
            try { return Array.from(unwrapped); } catch (e) { return []; }
        }
        return [];
    }

    function pickNonEmptyArray(...candidates) {
        for (const c of candidates) {
            const unwrapped = unwrapWatched(c);
            if (Array.isArray(unwrapped) && unwrapped.length > 0) return unwrapped;
        }
        return null;
    }

    function extractSymbolString(val) {
        const unwrapped = unwrapWatched(val);
        if (!unwrapped) return '';
        if (typeof unwrapped === 'string') return unwrapped.trim();
        if (typeof unwrapped === 'object') {
            const candidate = unwrapped.full_name || unwrapped.pro_name || unwrapped.symbol || unwrapped.name ||
                (unwrapped.exchange && (unwrapped.ticker || unwrapped.name) ? `${unwrapped.exchange}:${unwrapped.ticker || unwrapped.name}` : '');
            return typeof candidate === 'string' ? candidate.trim() : '';
        }
        return '';
    }

    /**
     * Deep-sanitizes arbitrary TradingView objects into plain, cloneable JSON
     * so window.postMessage and IndexedDB never fail with DataCloneError.
     */
    function sanitizeToJson(value, depth = 0, seen = new WeakSet()) {
        if (value === null || value === undefined) return null;
        const t = typeof value;
        if (t === 'string' || t === 'boolean') return value;
        if (t === 'number') return Number.isFinite(value) ? value : null;
        if (t === 'bigint') return value.toString();
        if (t === 'function' || t === 'symbol') return undefined;

        if (depth > 12) return undefined;

        if (typeof Node !== 'undefined' && value instanceof Node) return undefined;
        if (typeof Window !== 'undefined' && value instanceof Window) return undefined;

        if (seen.has(value)) return undefined;
        seen.add(value);

        if (Array.isArray(value)) {
            const arr = [];
            for (let i = 0; i < value.length; i++) {
                const item = sanitizeToJson(value[i], depth + 1, seen);
                if (item !== undefined) arr.push(item);
            }
            return arr;
        }

        if (value instanceof Set) {
            const arr = [];
            for (const item of value) {
                const s = sanitizeToJson(item, depth + 1, seen);
                if (s !== undefined) arr.push(s);
            }
            return arr;
        }

        if (value instanceof Map) {
            const obj = {};
            for (const [k, v] of value.entries()) {
                const s = sanitizeToJson(v, depth + 1, seen);
                if (s !== undefined) obj[String(k)] = s;
            }
            return obj;
        }

        // Unwrap TradingView Property / WatchedValue wrappers if they expose .value() and no plain data
        if (typeof value.value === 'function' && typeof value.subscribe === 'function') {
            try {
                return sanitizeToJson(value.value(), depth + 1, seen);
            } catch (e) {}
        }

        const out = {};
        let keys;
        try {
            keys = Object.keys(value);
        } catch (e) {
            return undefined;
        }

        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            if (k.startsWith('__react') || k === '_chartWidget' || k === '_model' || k === 'ownerSource') continue;
            let propVal;
            try {
                propVal = value[k];
            } catch (e) {
                continue;
            }
            if (typeof propVal === 'function' || typeof propVal === 'symbol') continue;
            const clean = sanitizeToJson(propVal, depth + 1, seen);
            if (clean !== undefined) {
                out[k] = clean;
            }
        }
        return out;
    }

    let cachedChartContext = null;

    function attachSymbolChangedSubscription(chartApi, chartModel) {
        if (!chartApi || chartApi.__hifySymbolSubAttached || typeof chartApi.onSymbolChanged !== 'function') return;
        try {
            const sub = chartApi.onSymbolChanged();
            if (sub && typeof sub.subscribe === 'function') {
                chartApi.__hifySymbolSubAttached = true;
                sub.subscribe(null, () => {
                    try {
                        const sym = detectActiveSymbol(chartApi, chartModel);
                        if (sym) {
                            window.postMessage({ type: 'HIFY_TV_SYMBOL_CHANGED', symbol: sym }, '*');
                        }
                    } catch (e) {}
                });
            }
        } catch (e) {}
    }

    /**
     * Locates the active TradingView chart API, chartWidget, and chartModel.
     */
    function findTradingViewChartContext() {
        if (cachedChartContext && cachedChartContext.chartModel) {
            try {
                const activeWidgetNow =
                    window.TradingViewApi?._activeChartWidgetWV?.value?.() ||
                    window.chartWidgetCollection?.activeChartWidget?.value?.() ||
                    null;
                const widgetChanged = activeWidgetNow && cachedChartContext.chartWidget && activeWidgetNow !== cachedChartContext.chartWidget;
                if (!widgetChanged &&
                    typeof cachedChartContext.chartModel.dataSources === 'function' &&
                    typeof cachedChartContext.chartModel.mainSeries === 'function') {
                    if (!cachedChartContext.chartApi) {
                        try {
                            cachedChartContext.chartApi =
                                (typeof window.TradingViewApi?.activeChart === 'function' ? window.TradingViewApi.activeChart() : null) ||
                                (typeof window.tvWidget?.activeChart === 'function' ? window.tvWidget.activeChart() : null) ||
                                (typeof cachedChartContext.chartWidget?.chartApi === 'function' ? cachedChartContext.chartWidget.chartApi() : null) ||
                                cachedChartContext.chartWidget?._chartApi ||
                                null;
                        } catch (e) {}
                    }
                    attachSymbolChangedSubscription(cachedChartContext.chartApi, cachedChartContext.chartModel);
                    return cachedChartContext;
                }
            } catch (e) {}
            cachedChartContext = null;
        }

        let chartApi = null;
        let chartWidget = null;
        let chartModel = null;

        try {
            if (window.TradingViewApi) {
                if (typeof window.TradingViewApi.activeChart === 'function') {
                    chartApi = window.TradingViewApi.activeChart();
                } else if (typeof window.TradingViewApi.chart === 'function') {
                    chartApi = window.TradingViewApi.chart(0);
                }
                if (window.TradingViewApi._activeChartWidgetWV && typeof window.TradingViewApi._activeChartWidgetWV.value === 'function') {
                    chartWidget = window.TradingViewApi._activeChartWidgetWV.value();
                }
            }
            if (!chartApi && window.tvWidget && typeof window.tvWidget.activeChart === 'function') {
                chartApi = window.tvWidget.activeChart();
            }
        } catch (e) {}

        if (!chartWidget && chartApi) {
            try {
                chartWidget = chartApi._chartWidget || chartApi.chartWidget || null;
            } catch (e) {}
        }

        if (!chartWidget && window.chartWidgetCollection) {
            try {
                if (typeof window.chartWidgetCollection.activeChartWidget?.value === 'function') {
                    chartWidget = window.chartWidgetCollection.activeChartWidget.value();
                } else if (typeof window.chartWidgetCollection.getAll === 'function') {
                    const all = window.chartWidgetCollection.getAll();
                    if (Array.isArray(all) && all.length > 0) chartWidget = all[0];
                }
            } catch (e) {}
        }

        if (!chartApi && chartWidget) {
            try {
                chartApi = (typeof chartWidget.chartApi === 'function' ? chartWidget.chartApi() : null) || chartWidget._chartApi || null;
            } catch (e) {}
        }

        if (!chartModel && chartWidget) {
            try {
                chartModel = typeof chartWidget.model === 'function' ? chartWidget.model() : (chartWidget._model || null);
            } catch (e) {}
        }
        if (!chartModel && chartApi) {
            try {
                if (typeof chartApi.chartModel === 'function') chartModel = chartApi.chartModel();
                else if (chartApi._model) chartModel = chartApi._model;
            } catch (e) {}
        }

        // Fallback: inspect React Fiber on chart container if chartModel is still missing
        if (!chartModel) {
            try {
                const probeSelectors = [
                    '.chart-gui-wrapper',
                    '.chart-widget',
                    '.layout__area--center',
                    '[data-name="legend-series-item"]'
                ];
                for (const sel of probeSelectors) {
                    const el = document.querySelector(sel);
                    if (!el) continue;
                    const fiberKey = Object.keys(el).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
                    if (!fiberKey) continue;
                    let fiber = el[fiberKey];
                    let steps = 0;
                    while (fiber && steps < 40) {
                        const candidates = [
                            fiber.stateNode,
                            fiber.memoizedProps,
                            fiber.memoizedProps?.chartWidget,
                            fiber.memoizedProps?.model,
                            fiber.stateNode?._chartWidget
                        ];
                        for (const c of candidates) {
                            if (!c || typeof c !== 'object') continue;
                            if (!chartWidget && typeof c.model === 'function' && typeof c.activate === 'function') {
                                chartWidget = c;
                                break;
                            }
                            if (typeof c.dataSources === 'function' && typeof c.mainSeries === 'function') {
                                chartModel = c;
                                break;
                            }
                        }
                        if (chartWidget || chartModel) break;
                        fiber = fiber.return;
                        steps++;
                    }
                    if (chartWidget || chartModel) break;
                }
            } catch (e) {}
        }

        if (!chartModel && chartWidget) {
            try {
                chartModel = typeof chartWidget.model === 'function' ? chartWidget.model() : (chartWidget._model || null);
            } catch (e) {}
        }

        if (chartModel && typeof chartModel.dataSources === 'function') {
            cachedChartContext = { chartApi, chartWidget, chartModel };
            attachSymbolChangedSubscription(chartApi, chartModel);
        }

        return { chartApi, chartWidget, chartModel };
    }

    /**
     * Dynamically detects the active chart ticker (no hardcoding).
     */
    function detectActiveSymbol(chartApi, chartModel) {
        try {
            if (chartApi) {
                if (typeof chartApi.symbolExt === 'function') {
                    const ext = chartApi.symbolExt();
                    if (ext) {
                        if (ext.full_name) return String(ext.full_name).toUpperCase();
                        if (ext.pro_name) return String(ext.pro_name).toUpperCase();
                        if (ext.exchange && ext.symbol) return `${ext.exchange}:${ext.symbol}`.toUpperCase();
                        if (ext.symbol) return String(ext.symbol).toUpperCase();
                    }
                }
                if (typeof chartApi.symbol === 'function') {
                    const sym = chartApi.symbol();
                    if (sym && typeof sym === 'string') return sym.toUpperCase();
                }
            }
        } catch (e) {}

        try {
            if (chartModel && typeof chartModel.mainSeries === 'function') {
                const ms = chartModel.mainSeries();
                if (ms) {
                    const info = valOf(ms, 'symbolInfo');
                    if (info && typeof info === 'object') {
                        if (info.full_name) return String(info.full_name).toUpperCase();
                        if (info.pro_name) return String(info.pro_name).toUpperCase();
                        if (info.exchange && info.name) return `${info.exchange}:${info.name}`.toUpperCase();
                        if (info.name) return String(info.name).toUpperCase();
                    }
                    const sym = valOf(ms, 'symbol');
                    if (sym && typeof sym === 'string') return sym.toUpperCase();
                }
            }
        } catch (e) {}

        return null;
    }

    /**
     * Checks whether a TradingView dataSource is a genuine LineTool / LineDataSource drawing.
     */
    function isRealLineToolSource(src, mainSeries) {
        if (!src || typeof src !== 'object' || src === mainSeries) return false;
        if (typeof src.isMainSeries === 'function' && valOf(src, 'isMainSeries') === true) return false;
        if (typeof src.isStudy === 'function' && valOf(src, 'isStudy') === true) return false;

        // If isLineTool is present (function or boolean), it must evaluate to true
        if (src.isLineTool !== undefined) {
            const flag = valOf(src, 'isLineTool');
            if (flag !== true) return false;
        }

        const rawType = String(
            valOf(src, 'toolName') ||
            valOf(src, 'name') ||
            valOf(src, 'type') ||
            src?.constructor?.name ||
            ''
        ).trim();

        if (!rawType || EXCLUDED_SOURCE_PATTERN.test(rawType)) return false;
        if (typeof src.metaInfo === 'function' || src._study) return false;

        // Require either LineTool* naming, explicit isLineTool=true, or drawing geometry API (points + state)
        const hasPointsApi = (
            typeof src.points === 'function' ||
            typeof src.getPoints === 'function' ||
            typeof src.normalizedPoints === 'function' ||
            typeof src.getAllPoints === 'function' ||
            typeof src.pointsCount === 'function' ||
            Array.isArray(src.points) ||
            Array.isArray(src._points)
        );
        const looksLikeLineToolName = /^LineTool/i.test(rawType) || valOf(src, 'isLineTool') === true || valOf(src, 'isLineDataSource') === true;
        const hasDrawingApi = typeof src.state === 'function' || hasPointsApi;

        return (looksLikeLineToolName && hasDrawingApi) || (hasPointsApi && typeof src.state === 'function');
    }

    /**
     * Collects deduplicated LineTool sources from chartModel and its panes.
     */
    function collectLineToolSources(chartModel) {
        const result = [];
        if (!chartModel) return { mainSeries: null, sources: result };

        let mainSeries = null;
        try { mainSeries = valOf(chartModel, 'mainSeries'); } catch (e) {}

        const candidateSources = [];
        try {
            candidateSources.push(...toArray(valOf(chartModel, 'dataSources')));
        } catch (e) {}

        try {
            const panes = toArray(valOf(chartModel, 'panes'));
            for (const pane of panes) {
                candidateSources.push(...toArray(valOf(pane, 'dataSources')));
            }
        } catch (e) {}

        const seenIds = new Set();
        for (const src of candidateSources) {
            if (!isRealLineToolSource(src, mainSeries)) continue;
            const id = String(valOf(src, 'id') || src._id || '');
            if (!id || seenIds.has(id)) continue;
            seenIds.add(id);
            result.push({ src, id });
        }
        return { mainSeries, sources: result };
    }

    /**
     * Computes a lightweight signature (id + points count/endpoints + text) to skip unchanged captures.
     */
    function computeDrawingSignature(sources, activeSymbol) {
        if (!sources || sources.length === 0) return `${activeSymbol || ''}|0`;
        const parts = [activeSymbol || '', String(sources.length)];
        for (let i = 0; i < sources.length; i++) {
            const { src, id } = sources[i];
            const pts = valOf(src, 'points') || src._points;
            const len = Array.isArray(pts) ? pts.length : 0;
            let pSig = '';
            if (len > 0) {
                const p0 = pts[0];
                const pLast = pts[len - 1];
                const t0 = p0?.time_t ?? p0?.time ?? p0?.index ?? '';
                const v0 = p0?.price ?? '';
                const tL = pLast?.time_t ?? pLast?.time ?? pLast?.index ?? '';
                const vL = pLast?.price ?? '';
                pSig = `${t0}:${v0}:${tL}:${vL}`;
            }
            let txt = '';
            try {
                const props = valOf(src, 'properties');
                if (props && typeof props.text === 'string') txt = props.text;
                else if (typeof src._properties?.childs?.text?.value === 'function') txt = String(src._properties.childs.text.value() || '');
            } catch (e) {}
            parts.push(`${id}#${len}#${pSig}#${txt}`);
        }
        return parts.join('|');
    }

    /**
     * Extracts all real LineTool drawings from the active chart into plain JSON.
     */
    function captureActiveChartDrawings(options = {}) {
        const { chartApi, chartModel } = findTradingViewChartContext();
        const activeSymbol = detectActiveSymbol(chartApi, chartModel);
        const drawings = [];
        const seenIds = new Set();

        // Build ID -> official shape name map from chartApi.getAllShapes() when available
        // so minified production LineTool constructors still retain their exact shape name.
        const shapeNameById = new Map();
        if (chartApi && typeof chartApi.getAllShapes === 'function') {
            try {
                const allShapes = chartApi.getAllShapes();
                if (Array.isArray(allShapes)) {
                    for (const s of allShapes) {
                        if (s && s.id && s.name) {
                            shapeNameById.set(String(s.id), String(s.name));
                        }
                    }
                }
            } catch (e) {}
        }

        // Layer A: Internal ChartModel dataSources (full serialized state + points)
        let signature = '';
        if (chartModel) {
            const { sources } = collectLineToolSources(chartModel);
            signature = computeDrawingSignature(sources, activeSymbol);

            if (options && options.ifChangedSince && options.ifChangedSince === signature) {
                return {
                    ok: true,
                    unchanged: true,
                    symbol: activeSymbol,
                    signature,
                    count: sources.length
                };
            }

            for (const { src, id } of sources) {
                seenIds.add(id);

                let rawState = null;
                if (typeof src.state === 'function') {
                    try { rawState = src.state(false); } catch (e) {
                        try { rawState = src.state(); } catch (e2) {}
                    }
                }

                const rawType = String(
                    rawState?.type ||
                    valOf(src, 'toolName') ||
                    valOf(src, 'name') ||
                    valOf(src, 'type') ||
                    shapeNameById.get(id) ||
                    src?.constructor?.name ||
                    ''
                );
                const type = (/^LineTool/i.test(rawType) || !shapeNameById.has(id))
                    ? rawType
                    : shapeNameById.get(id);

                const rawPoints = pickNonEmptyArray(
                    valOf(src, 'points'),
                    valOf(src, 'normalizedPoints'),
                    valOf(src, 'getPoints'),
                    valOf(src, 'getAllPoints'),
                    src._points
                );
                const rawProps = valOf(src, 'properties');

                let mergedState = rawState && typeof rawState === 'object' ? sanitizeToJson(rawState) : {};
                if (!mergedState || typeof mergedState !== 'object') mergedState = {};

                if ((!Array.isArray(mergedState.points) || mergedState.points.length === 0) && Array.isArray(rawPoints)) {
                    mergedState.points = sanitizeToJson(rawPoints);
                }
                if (!mergedState.state && rawProps && typeof rawProps === 'object') {
                    mergedState.properties = sanitizeToJson(rawProps);
                }

                const srcSymbol =
                    extractSymbolString(valOf(src, 'symbol')) ||
                    extractSymbolString(mergedState?.state?.symbol) ||
                    extractSymbolString(mergedState?.symbol) ||
                    activeSymbol ||
                    '';
                const normSymForCmp = (s) => String(s || '').trim().toUpperCase().replace(/^([A-Z0-9]+)_DLY:/, '$1:').replace(/[-&]/g, '_');
                const normSrcSym = normSymForCmp(srcSymbol);
                const normActSym = normSymForCmp(activeSymbol);
                if (normSrcSym && normActSym && normSrcSym !== normActSym) {
                    const bareSrc = normSrcSym.includes(':') ? normSrcSym.split(':').slice(1).join(':') : normSrcSym;
                    const bareAct = normActSym.includes(':') ? normActSym.split(':').slice(1).join(':') : normActSym;
                    if (bareSrc !== bareAct) {
                        continue;
                    }
                }

                drawings.push({
                    id,
                    type,
                    symbol: String(srcSymbol).toUpperCase(),
                    state: mergedState
                });
            }
        }

        // Layer B: Official/Wrapped TradingViewApi.activeChart().getAllShapes() fallback
        if (drawings.length === 0 && chartApi && typeof chartApi.getAllShapes === 'function') {
            try {
                const shapes = chartApi.getAllShapes();
                if (Array.isArray(shapes)) {
                    for (const item of shapes) {
                        const id = String(item?.id || '');
                        const type = String(item?.name || '');
                        if (!id || seenIds.has(id) || EXCLUDED_SOURCE_PATTERN.test(type)) continue;
                        seenIds.add(id);

                        let shapeApi = null;
                        try {
                            if (typeof chartApi.getShapeById === 'function') {
                                shapeApi = chartApi.getShapeById(item.id);
                            }
                        } catch (e) {}

                        const points = shapeApi
                            ? sanitizeToJson(pickNonEmptyArray(valOf(shapeApi, 'getPoints'), valOf(shapeApi, 'points')) || [])
                            : [];
                        const properties = shapeApi ? sanitizeToJson(valOf(shapeApi, 'getProperties') || valOf(shapeApi, 'properties')) : {};

                        drawings.push({
                            id,
                            type,
                            symbol: activeSymbol || '',
                            state: {
                                points: Array.isArray(points) ? points : [],
                                properties: properties && typeof properties === 'object' ? properties : {}
                            }
                        });
                    }
                }
            } catch (e) {}
        }

        const debug = drawings.length === 0 ? {
            hasModel: Boolean(chartModel),
            hasApi: Boolean(chartApi),
            dsCount: chartModel ? toArray(valOf(chartModel, 'dataSources')).length : -1,
            shapesCount: (chartApi && typeof chartApi.getAllShapes === 'function') ? (chartApi.getAllShapes()?.length || 0) : -1
        } : undefined;

        return {
            ok: true,
            symbol: activeSymbol,
            signature,
            drawings,
            count: drawings.length,
            ...(debug ? { debug } : {})
        };
    }

    /**
     * Clears all real LineTool drawings from the active chart (never MainSeries or Studies).
     */
    function clearActiveChartDrawings() {
        const { chartApi, chartModel } = findTradingViewChartContext();
        const activeSymbol = detectActiveSymbol(chartApi, chartModel);
        let removedCount = 0;

        if (chartModel) {
            const { mainSeries, sources: toRemove } = collectLineToolSources(chartModel);

            for (const { src, id } of toRemove) {
                let removed = false;
                try {
                    if (chartApi && typeof chartApi.removeEntity === 'function') {
                        chartApi.removeEntity(id);
                        removed = true;
                    }
                } catch (e) {}

                if (!removed) {
                    try {
                        const um = typeof chartModel.undoModel === 'function' ? chartModel.undoModel() : null;
                        if (um && typeof um.removeSource === 'function') {
                            um.removeSource(src);
                            removed = true;
                        }
                    } catch (e) {}
                }

                if (!removed) {
                    try {
                        if (typeof chartModel.removeSource === 'function') {
                            chartModel.removeSource(src);
                            removed = true;
                        }
                    } catch (e) {}
                }

                if (removed) removedCount++;
            }

            // Verify no LineTool sources remain across model and panes; if any survived removeEntity, force removeAllShapes()
            try {
                const { sources: remainingSources } = collectLineToolSources(chartModel);
                if (remainingSources.length > 0 && chartApi && typeof chartApi.removeAllShapes === 'function') {
                    chartApi.removeAllShapes();
                    removedCount = Math.max(removedCount, toRemove.length);
                }
            } catch (e) {}

            try {
                if (typeof chartModel.lightUpdate === 'function') chartModel.lightUpdate();
                else if (typeof chartModel.updateAllViews === 'function') chartModel.updateAllViews();
            } catch (e) {}

            if (removedCount > 0) {
                return {
                    ok: true,
                    symbol: activeSymbol,
                    removedCount
                };
            }
        }

        if (chartApi && typeof chartApi.removeAllShapes === 'function') {
            try {
                const remainingShapes = typeof chartApi.getAllShapes === 'function' ? (chartApi.getAllShapes()?.length || 0) : 0;
                if (remainingShapes > 0) {
                    chartApi.removeAllShapes();
                    removedCount = Math.max(removedCount, remainingShapes);
                }
            } catch (e) {}
        }

        return {
            ok: true,
            symbol: activeSymbol,
            removedCount
        };
    }

    const LINE_TOOL_TO_SHAPE_NAME = {
        LineToolTrendLine: 'trend_line',
        LineToolHorzLine: 'horizontal_line',
        LineToolHorzRay: 'horizontal_ray',
        LineToolVertLine: 'vertical_line',
        LineToolRay: 'ray',
        LineToolExtended: 'extended',
        LineToolInfoLine: 'info_line',
        LineToolTrendAngle: 'trend_angle',
        LineToolParallelChannel: 'parallel_channel',
        LineToolFibRetracement: 'fib_retracement',
        LineToolRectangle: 'rectangle',
        LineToolRotatedRectangle: 'rotated_rectangle',
        LineToolEllipse: 'ellipse',
        LineToolTriangle: 'triangle',
        LineToolPolyline: 'polyline',
        LineToolBrush: 'brush',
        LineToolHighlighter: 'highlighter',
        LineToolText: 'text',
        LineToolAnchoredText: 'anchored_text',
        LineToolNote: 'note',
        LineToolTextNote: 'text_note',
        LineToolPriceNote: 'price_note',
        LineToolCallout: 'callout',
        LineToolBalloon: 'balloon',
        LineToolComment: 'comment',
        LineToolPriceLabel: 'price_label',
        LineToolArrow: 'arrow',
        LineToolArrowMarkUp: 'arrow_up',
        LineToolArrowMarkDown: 'arrow_down',
        LineToolPriceRange: 'price_range',
        LineToolDateRange: 'date_range',
        LineToolDateAndPriceRange: 'date_and_price_range',
        LineToolRiskRewardLong: 'long_position',
        LineToolRiskRewardShort: 'short_position',
        LineToolLongPosition: 'long_position',
        LineToolShortPosition: 'short_position',
        LineToolCrossLine: 'cross_line',
        LineToolCircle: 'circle',
        LineToolArc: 'arc',
        LineToolCurve: 'curve',
        LineToolDoubleCurve: 'double_curve',
        LineToolPath: 'path',
        LineToolPitchfork: 'pitchfork',
        LineToolFibChannel: 'fib_channel',
        LineToolFibTimeZone: 'fib_timezone',
        LineToolFlagMark: 'flag',
        LineToolAnchoredNote: 'anchored_note',
        LineToolAnchoredVWAP: 'anchored_vwap',
        LineToolForecast: 'forecast',
        LineToolBarsPattern: 'bars_pattern'
    };

    function resolveShapeNamesForTool(toolType, fallbackType) {
        const names = [];
        if (toolType && LINE_TOOL_TO_SHAPE_NAME[toolType]) {
            names.push(LINE_TOOL_TO_SHAPE_NAME[toolType]);
        }
        if (toolType && toolType.startsWith('LineTool')) {
            const stripped = toolType.replace(/^LineTool/, '');
            const snake = stripped.replace(/([A-Z])/g, (m, c, idx) => (idx > 0 ? '_' : '') + c.toLowerCase());
            if (snake && !names.includes(snake)) names.push(snake);
        }
        if (fallbackType) {
            const fbSnake = String(fallbackType).trim().toLowerCase().replace(/\s+/g, '_');
            if (fbSnake && !names.includes(fbSnake)) names.push(fbSnake);
        }
        if (toolType && !names.includes(toolType)) {
            names.push(toolType);
        }
        return names;
    }

    /**
     * Restores saved LineTool drawings onto the active chart using TradingView's shape API.
     */
    async function restoreChartDrawings(drawings) {
        if (!Array.isArray(drawings) || drawings.length === 0) {
            return { ok: false, restoredCount: 0, error: 'No drawings to restore' };
        }

        const { chartApi, chartModel } = findTradingViewChartContext();
        const activeSymbol = detectActiveSymbol(chartApi, chartModel);
        if (!chartApi) {
            return { ok: false, symbol: activeSymbol, restoredCount: 0, error: 'TradingView chartApi not available' };
        }

        let fallbackTime = Math.floor(Date.now() / 1000);
        try {
            if (typeof chartApi.getVisibleRange === 'function') {
                const vr = chartApi.getVisibleRange();
                if (vr && Number.isFinite(Number(vr.from)) && Number.isFinite(Number(vr.to))) {
                    fallbackTime = Math.floor((Number(vr.from) + Number(vr.to)) / 2);
                }
            }
        } catch (e) {}

        let restoredCount = 0;
        const errors = [];
        let methodUsed = 'none';
        let firstShapeAttempted = '';
        let firstPtsCount = 0;
        let skippedBySymbol = 0;

        let undoModel = null;
        let macroStarted = false;
        try {
            undoModel = chartModel && typeof chartModel.undoModel === 'function' ? chartModel.undoModel() : null;
            if (undoModel && typeof undoModel.beginUndoMacro === 'function' && typeof undoModel.endUndoMacro === 'function') {
                undoModel.beginUndoMacro('HIFY Restore Drawings');
                macroStarted = true;
            }
        } catch (e) {
            macroStarted = false;
        }

        try {
            const normSymCmp = (s) => String(s || '').trim().toUpperCase().replace(/^([A-Z0-9]+)_DLY:/, '$1:').replace(/[-&]/g, '_');
            const normActiveSym = normSymCmp(activeSymbol);
            for (const d of drawings) {
                const rawDSym = normSymCmp(
                    extractSymbolString(d?.symbol) ||
                    extractSymbolString(d?.state?.state?.symbol) ||
                    extractSymbolString(d?.state?.symbol) ||
                    ''
                );
                if (rawDSym && normActiveSym && rawDSym !== normActiveSym) {
                    const bareD = rawDSym.includes(':') ? rawDSym.split(':').slice(1).join(':') : rawDSym;
                    const bareAct = normActiveSym.includes(':') ? normActiveSym.split(':').slice(1).join(':') : normActiveSym;
                    if (bareD && bareAct && bareD !== bareAct) {
                        skippedBySymbol++;
                        continue;
                    }
                }
                let restored = false;
                const rawState = d?.state || {};
                const toolType = rawState?.type || d?.type || '';
                const rawPoints = pickNonEmptyArray(rawState?.points, rawState?.state?.points, d?.points) || [];
                const rawPropsObj = (rawState?.state && typeof rawState.state === 'object')
                    ? rawState.state
                    : (rawState?.properties && typeof rawState.properties === 'object' ? rawState.properties : {});
                // Strip cross-symbol / global-sync keys so restored drawings stay strictly on the active symbol
                const propsObj = { ...rawPropsObj };
                delete propsObj.linkKey;
                delete propsObj.symbol;
                delete propsObj.syncInLayout;
                delete propsObj.isSynced;

                const textContent = typeof propsObj?.text === 'string'
                    ? propsObj.text
                    : (typeof rawState?.text === 'string' ? rawState.text : undefined);

                const apiPoints = rawPoints.map(p => {
                    if (!p || typeof p !== 'object') return null;
                    const hasT = p.time_t !== undefined && p.time_t !== null && p.time_t !== '';
                    const hasTime = p.time !== undefined && p.time !== null && p.time !== '';
                    let rawT = hasT ? Number(p.time_t) : (hasTime ? Number(p.time) : NaN);
                    if (Number.isFinite(rawT) && rawT > 1e12) {
                        rawT = Math.floor(rawT / 1000);
                    }
                    const hasP = p.price !== undefined && p.price !== null && p.price !== '';
                    const rawP = hasP ? Number(p.price) : NaN;
                    const pt = {
                        time: Number.isFinite(rawT) ? rawT : (Number.isFinite(rawP) ? fallbackTime : NaN),
                        price: Number.isFinite(rawP) ? rawP : (Number.isFinite(rawT) ? 0 : NaN)
                    };
                    if (p.offset && Number.isFinite(Number(p.offset)) && Number(p.offset) !== 0) {
                        pt.offset = Number(p.offset);
                    }
                    return pt;
                }).filter(p => p && Number.isFinite(p.time) && Number.isFinite(p.price));

                if (apiPoints.length === 0) {
                    errors.push(`${toolType || 'unknown'}: no valid points`);
                    continue;
                }

                const candidateNames = resolveShapeNamesForTool(toolType, d?.type);
                if (!firstPtsCount) firstPtsCount = apiPoints.length;
                if (!firstShapeAttempted && candidateNames.length > 0) firstShapeAttempted = candidateNames[0];

                for (const shapeName of candidateNames) {
                    if (restored) break;

                    const baseOptions = { shape: shapeName };
                    if (typeof textContent === 'string' && textContent.length > 0) {
                        baseOptions.text = textContent;
                    }
                    const optionsWithOverrides = (propsObj && Object.keys(propsObj).length > 0)
                        ? { ...baseOptions, overrides: propsObj }
                        : baseOptions;

                    const attemptOptions = optionsWithOverrides !== baseOptions
                        ? [optionsWithOverrides, baseOptions]
                        : [baseOptions];

                    for (const shapeOptions of attemptOptions) {
                        if (restored) break;
                        try {
                            let createdId = null;
                            let calledApi = false;
                            if (apiPoints.length >= 2 && typeof chartApi.createMultipointShape === 'function') {
                                calledApi = true;
                                createdId = chartApi.createMultipointShape(apiPoints, shapeOptions);
                                if (createdId && typeof createdId.then === 'function') {
                                    createdId = await createdId;
                                }
                                if (createdId) methodUsed = `createMultipointShape(${shapeName})`;
                            } else if (apiPoints.length === 1) {
                                if (typeof chartApi.createShape === 'function') {
                                    calledApi = true;
                                    createdId = chartApi.createShape(apiPoints[0], shapeOptions);
                                    if (createdId && typeof createdId.then === 'function') {
                                        createdId = await createdId;
                                    }
                                    if (createdId) methodUsed = `createShape(${shapeName})`;
                                }
                                if (!createdId && typeof chartApi.createMultipointShape === 'function') {
                                    calledApi = true;
                                    createdId = chartApi.createMultipointShape([apiPoints[0]], shapeOptions);
                                    if (createdId && typeof createdId.then === 'function') {
                                        createdId = await createdId;
                                    }
                                    if (createdId) methodUsed = `createMultipointShape1(${shapeName})`;
                                }
                            }

                            if (!createdId && calledApi) {
                                errors.push(`${shapeName}: returned null`);
                            } else if (!calledApi) {
                                errors.push(`${shapeName}: no createShape/createMultipointShape API`);
                            }

                            if (createdId) {
                                restored = true;
                                try {
                                    if (typeof chartApi.getShapeById === 'function') {
                                        const shapeApi = chartApi.getShapeById(createdId);
                                        if (shapeApi && typeof shapeApi.setProperties === 'function') {
                                            if (propsObj && Object.keys(propsObj).length > 0) {
                                                shapeApi.setProperties(propsObj);
                                            }
                                            if (textContent !== undefined && propsObj?.text !== textContent) {
                                                shapeApi.setProperties({ text: textContent });
                                            }
                                        }
                                    }
                                } catch (propErr) {}
                            }
                        } catch (e) {
                            errors.push(`${shapeName}: ${e?.message || e}`);
                        }
                    }
                }

                if (restored) restoredCount++;
            }
        } finally {
            if (macroStarted && undoModel) {
                try { undoModel.endUndoMacro(); } catch (e) {}
            }
        }

        if (restoredCount > 0) {
            try {
                if (chartModel) {
                    if (typeof chartModel.lightUpdate === 'function') chartModel.lightUpdate();
                    else if (typeof chartModel.updateAllViews === 'function') chartModel.updateAllViews();
                }
            } catch (e) {}
        }

        const diagError = restoredCount === 0
            ? `[A:${chartApi ? 1 : 0} cms:${typeof chartApi?.createMultipointShape === 'function' ? 1 : 0} cs:${typeof chartApi?.createShape === 'function' ? 1 : 0} pts:${firstPtsCount} skip:${skippedBySymbol} shape:${firstShapeAttempted || 'none'}]`
            : undefined;

        return {
            ok: restoredCount > 0,
            symbol: activeSymbol,
            restoredCount,
            totalRequested: drawings.length,
            methodUsed,
            ...(diagError && errors.length === 0 ? { error: `Restore failed ${diagError}` } : {}),
            errors: errors.slice(0, 5)
        };
    }

    window.__hifyCaptureActiveChartDrawings = captureActiveChartDrawings;
    window.__hifyClearActiveChartDrawings = clearActiveChartDrawings;
    window.__hifyRestoreChartDrawings = restoreChartDrawings;
    window.__hifyGetActiveChartSymbol = function () {
        const { chartApi, chartModel } = findTradingViewChartContext();
        return detectActiveSymbol(chartApi, chartModel);
    };

    if (!window.__hifyTvMainBridgeListenerRegistered) {
        window.__hifyTvMainBridgeListenerRegistered = true;
        window.addEventListener('message', (event) => {
        if (event.source !== window || !event.data) return;
        const msgType = event.data.type;
        const requestId = event.data.requestId;

        if (msgType === 'HIFY_TV_GET_SYMBOL_REQ') {
            try {
                const { chartApi, chartModel } = findTradingViewChartContext();
                const symbol = detectActiveSymbol(chartApi, chartModel);
                const hasSymbolSub = Boolean(chartApi?.__hifySymbolSubAttached);
                window.postMessage({ type: 'HIFY_TV_GET_SYMBOL_RES', requestId, ok: true, symbol, hasSymbolSub }, '*');
            } catch (err) {
                window.postMessage({ type: 'HIFY_TV_GET_SYMBOL_RES', requestId, ok: false, symbol: null, hasSymbolSub: false }, '*');
            }
            return;
        }

        if (msgType === 'HIFY_TV_SET_SYMBOL_REQ') {
            try {
                const rawTarget = String(event.data.symbol || '').trim();
                const targetSymbol = rawTarget.includes(':')
                    ? rawTarget.split(':')[0] + ':' + rawTarget.split(':').slice(1).join(':').replace(/[-&]/g, '_')
                    : rawTarget.replace(/[-&]/g, '_');
                const { chartApi, chartWidget, chartModel } = findTradingViewChartContext();
                let method = '';
                if (targetSymbol) {
                    if (chartApi && typeof chartApi.setSymbol === 'function') {
                        chartApi.setSymbol(targetSymbol);
                        method = 'chartApi.setSymbol';
                    } else if (chartWidget && typeof chartWidget.setSymbol === 'function') {
                        chartWidget.setSymbol(targetSymbol);
                        method = 'chartWidget.setSymbol';
                    } else if (chartModel && typeof chartModel.setSymbol === 'function') {
                        chartModel.setSymbol(targetSymbol);
                        method = 'chartModel.setSymbol';
                    } else if (window.TradingViewApi && typeof window.TradingViewApi.activeChart === 'function') {
                        const ac = window.TradingViewApi.activeChart();
                        if (ac && typeof ac.setSymbol === 'function') {
                            ac.setSymbol(targetSymbol);
                            method = 'TradingViewApi.activeChart.setSymbol';
                        }
                    }
                }
                if (method) {
                    window.postMessage({ type: 'HIFY_TV_SET_SYMBOL_RES', requestId, ok: true, method }, '*');
                } else {
                    window.postMessage({ type: 'HIFY_TV_SET_SYMBOL_RES', requestId, ok: false, error: 'setSymbol unavailable' }, '*');
                }
            } catch (err) {
                window.postMessage({ type: 'HIFY_TV_SET_SYMBOL_RES', requestId, ok: false, error: err?.message || String(err) }, '*');
            }
            return;
        }

        if (msgType === 'HIFY_TV_PRE_SWITCH_REQ') {
            try {
                const result = captureActiveChartDrawings();
                if (result && result.ok && result.count > 0) {
                    clearActiveChartDrawings();
                    window.postMessage({ type: 'HIFY_TV_PRE_SWITCH_RES', requestId, ...result, cleared: true }, '*');
                } else {
                    window.postMessage({
                        type: 'HIFY_TV_PRE_SWITCH_RES',
                        requestId,
                        ok: true,
                        symbol: result?.symbol || null,
                        drawings: [],
                        count: 0,
                        cleared: false
                    }, '*');
                }
            } catch (err) {
                window.postMessage({
                    type: 'HIFY_TV_PRE_SWITCH_RES',
                    requestId,
                    ok: false,
                    symbol: null,
                    drawings: [],
                    count: 0,
                    cleared: false,
                    error: err?.message || String(err)
                }, '*');
            }
            return;
        }

        if (msgType === 'HIFY_TV_CLEAR_DRAWINGS_REQ') {
            try {
                const result = clearActiveChartDrawings();
                window.postMessage({ type: 'HIFY_TV_CLEAR_DRAWINGS_RES', requestId, ...result }, '*');
            } catch (err) {
                window.postMessage({ type: 'HIFY_TV_CLEAR_DRAWINGS_RES', requestId, ok: false, removedCount: 0, error: err?.message || String(err) }, '*');
            }
            return;
        }

        if (msgType === 'HIFY_TV_RESTORE_DRAWINGS_REQ') {
            (async () => {
                try {
                    const drawings = Array.isArray(event.data.drawings) ? event.data.drawings : [];
                    const result = await restoreChartDrawings(drawings);
                    window.postMessage({ type: 'HIFY_TV_RESTORE_DRAWINGS_RES', requestId, ...result }, '*');
                } catch (err) {
                    window.postMessage({ type: 'HIFY_TV_RESTORE_DRAWINGS_RES', requestId, ok: false, restoredCount: 0, error: err?.message || String(err) }, '*');
                }
            })();
            return;
        }

        if (msgType !== 'HIFY_TV_CAPTURE_DRAWINGS_REQ') return;

        try {
            const result = captureActiveChartDrawings({ ifChangedSince: event.data.ifChangedSince || '' });
            window.postMessage({
                type: 'HIFY_TV_CAPTURE_DRAWINGS_RES',
                requestId,
                ...result
            }, '*');
        } catch (err) {
            window.postMessage({
                type: 'HIFY_TV_CAPTURE_DRAWINGS_RES',
                requestId,
                ok: false,
                symbol: null,
                drawings: [],
                count: 0,
                error: err?.message || String(err)
            }, '*');
        }
        });

        let unloadBackupHandled = false;
        const handlePageUnloadDrawingBackup = () => {
            if (unloadBackupHandled) return;
            unloadBackupHandled = true;
            try {
                const result = captureActiveChartDrawings();
                if (result && result.ok && result.count > 0 && result.count < 30 && result.symbol) {
                    const normalizedSym = String(result.symbol).trim().toUpperCase().replace(/^([A-Z0-9]+)_DLY:/, '$1:');
                    const payload = {
                        symbol: normalizedSym,
                        drawings: result.drawings,
                        count: result.count,
                        updatedAt: Date.now()
                    };
                    localStorage.setItem('hify_pending_drawings_backup', JSON.stringify(payload));
                    clearActiveChartDrawings();
                }
            } catch (err) {}
        };

        window.addEventListener('pagehide', handlePageUnloadDrawingBackup);
        window.addEventListener('beforeunload', handlePageUnloadDrawingBackup);
        window.addEventListener('pageshow', (event) => {
            if (event.persisted) unloadBackupHandled = false;
        });
    }
})();
