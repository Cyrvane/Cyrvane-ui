import {
  type EnvironmentProviders,
  Injectable,
  computed,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  signal,
} from '@angular/core';
import { type CyrConfigOptions, CyrConfig } from './config';
import { CyrInvalidScroller } from './scroll-to-invalid';
import { CyrRipple } from './ripple';

/**
 * Internal texts of the components (accessible labels, empty messages, buttons).
 * `{0}`, `{1}` are replaced with `cyrFormat`.
 */
export interface CyrTexts {
  common: {
    clear: string;
    close: string;
    confirm: string;
    cancel: string;
    loading: string;
    search: string;
    select: string;
    previous: string;
    next: string;
    expand: string;
    collapse: string;
    remove: string;
    /** `{0}`: what is removed. */
    removeItem: string;
    moreActions: string;
    noResults: string;
    noOptions: string;
    noItems: string;
    breadcrumb: string;
    scrollTop: string;
    notifications: string;
    menu: string;
    steps: string;
    completed: string;
    /** `{0}`: moved item, `{1}`: reference item. */
    movedBefore: string;
    /** `{0}`: moved item, `{1}`: reference item. */
    movedAfter: string;
    /** `{0}`: moved item, `{1}`: new parent. */
    movedInside: string;
    pdfDocument: string;
    openInNewTab: string;
    download: string;
    copy: string;
    copied: string;
    copyFailed: string;
    code: string;
    resize: string;
    uploading: string;
    processing: string;
    uploadFailed: string;
    readyToUpload: string;
    retry: string;
    toggleSidebar: string;
    navigation: string;
  };
  countdown: {
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    day: string;
    hour: string;
    minute: string;
    second: string;
  };
  viewer3d: {
    loading: string;
    error: string;
    unsupported: string;
    reset: string;
    autoRotate: string;
    inspector: string;
    scene: string;
    stats: string;
    nodes: string;
    meshes: string;
    triangles: string;
    vertices: string;
    materials: string;
    textures: string;
    show: string;
    select: string;
    hint: string;
    ignored: string;
    annotations: string;
    previous: string;
    next: string;
    close: string;
    point: string;
    counter: string;
  };
  image: {
    preview: string;
    zoomIn: string;
    zoomOut: string;
    reset: string;
    error: string;
    /** Kind of image read by screen readers, such as "360° image". */
    panorama: string;
    /** How to look around a 360° image. */
    view360: string;
  };
  video: {
    play: string;
    pause: string;
    replay: string;
    mute: string;
    unmute: string;
    volume: string;
    seek: string;
    /** Current time and duration: `{0} of {1}`. */
    timeOf: string;
    captions: string;
    speed: string;
    pictureInPicture: string;
    fullscreen: string;
    exitFullscreen: string;
    remainingTime: string;
    settings: string;
    ambientMode: string;
    normalSpeed: string;
    off: string;
    theater: string;
    exitTheater: string;
    /** Description of a 360° video and how to look around. */
    view360: string;
    error: string;
  };
  notificationCenter: {
    title: string;
    trigger: string;
    markAllRead: string;
    markRead: string;
    remove: string;
    empty: string;
    emptyDescription: string;
    unread: string;
  };
  kanban: {
    instructions: string;
    grabbed: string;
    moved: string;
    dropped: string;
    cancelled: string;
    empty: string;
    limit: string;
    overLimit: string;
    collapse: string;
    expand: string;
  };
  sortableList: {
    instructions: string;
    grabbed: string;
    moved: string;
    dropped: string;
    cancelled: string;
  };
  tableOfContents: {
    title: string;
  };
  mention: {
    empty: string;
    results: string;
  };
  options: {
    /** Field text while the options are loading. */
    loading: string;
    selectAll: string;
    unselectAll: string;
    filter: string;
    filterPlaceholder: string;
    showSuggestions: string;
    noMatches: string;
    noneSelected: string;
    /** `{0}`: count. */
    resultsAvailable: string;
    /** `{0}`: count. */
    selectedCount: string;
  };
  calendar: {
    today: string;
    day: string;
    week: string;
    month: string;
    days: string;
    year: string;
    agenda: string;
    showWeekends: string;
    noEvents: string;
    /** Label of the menu of views. */
    view: string;
    allDay: string;
    /** `{0}`: how many more events. */
    more: string;
    /** `{0}`: number of events. */
    eventCount: string;
    /** `{0}`: the day (and person or room), `{1}`: the time. */
    slot: string;
    keyboardHint: string;
    /** `{0}`: event, `{1}`: new day and time. */
    moved: string;
  };
  datepicker: {
    /** Field placeholder when `placeholder` is not passed. */
    placeholder: string;
    choose: string;
    /** `{0}`: selected date. */
    chooseWithValue: string;
    today: string;
    chooseMonth: string;
    chooseYear: string;
    years: string;
    previousDecade: string;
    previousYear: string;
    previousMonth: string;
    nextDecade: string;
    nextYear: string;
    nextMonth: string;
    months: string;
    nextHour: string;
    previousHour: string;
    nextMinute: string;
    previousMinute: string;
    nextSecond: string;
    previousSecond: string;
  };
  dialog: {
    minimize: string;
    maximize: string;
  };
  number: {
    increment: string;
    decrement: string;
  };
  password: {
    prompt: string;
    weak: string;
    medium: string;
    strong: string;
    show: string;
    hide: string;
    requirements: string;
    /** `{0}`: minimum number of characters. */
    minLength: string;
    lowercase: string;
    uppercase: string;
    number: string;
    met: string;
    unmet: string;
    /** `{0}`: requirements met; `{1}`: total. */
    requirementsMet: string;
  };
  color: {
    /** `{0}`: current color. */
    choose: string;
    area: string;
    saturation: string;
    /** `{0}`: percentage. */
    saturationValue: string;
    saturationSlider: string;
    brightness: string;
    /** `{0}`: percentage. */
    brightnessValue: string;
    hue: string;
    /** `{0}`: degrees. */
    hueValue: string;
    alpha: string;
    /** `{0}`: percentage. */
    alphaValue: string;
    eyeDropper: string;
    format: string;
    value: string;
  };
  otp: {
    /** `{0}`: position. */
    character: string;
    allSelected: string;
  };
  textEditor: {
    toolbar: string;
    blockStyle: string;
    paragraph: string;
    heading1: string;
    heading2: string;
    heading3: string;
    bold: string;
    italic: string;
    underline: string;
    strike: string;
    code: string;
    textColor: string;
    highlight: string;
    bulletList: string;
    orderedList: string;
    blockquote: string;
    taskList: string;
    codeBlock: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    alignJustify: string;
    link: string;
    linkUrl: string;
    applyLink: string;
    removeLink: string;
    cancel: string;
    divider: string;
    clear: string;
    undo: string;
    redo: string;
  };
  signaturePad: {
    /** Accessible name of the drawing area without a label. */
    signature: string;
    placeholder: string;
    undo: string;
    clear: string;
  };
  rating: {
    /** `{0}`: value, singular. */
    star: string;
    /** `{0}`: value, plural. */
    stars: string;
  };
  carousel: {
    carousel: string;
    slide: string;
    slideLabel: string;
    goToSlide: string;
    previousSlide: string;
    nextSlide: string;
    play: string;
    pause: string;
    pagination: string;
  };
  slider: {
    minimum: string;
    maximum: string;
  };
  fileUpload: {
    drop: string;
    choose: string;
    upload: string;
    cancel: string;
    noFile: string;
    /** Accessible name of the progress bar. */
    progress: string;
    /** Name of the queued files list. */
    pending: string;
    /** Name of the uploaded files list. */
    completed: string;
    uploaded: string;
    failed: string;
    queuedOne: string;
    /** `{0}`: count. */
    queued: string;
    /** `{0}`: file name. */
    invalidTypeSummary: string;
    /** `{0}`: allowed types. */
    invalidTypeDetail: string;
    /** `{0}`: file name. */
    invalidSizeSummary: string;
    /** `{0}`: maximum size. */
    invalidSizeDetail: string;
    invalidLimitSummary: string;
    /** `{0}`: limit. */
    invalidLimitDetail: string;
  };
  pickList: {
    moveAllToTarget: string;
    moveAllToSource: string;
    moveToTarget: string;
    moveToSource: string;
    moveTop: string;
    moveUp: string;
    moveDown: string;
    moveBottom: string;
    source: string;
    target: string;
    filter: string;
    empty: string;
    emptyFilter: string;
    /** `{0}`: number of items. */
    moved: string;
    reordered: string;
  };
  paginator: {
    label: string;
    first: string;
    last: string;
    /** `{0}`: page number. */
    page: string;
    /** `{0}` first row, `{1}` last row, `{2}` total. */
    range: string;
    rowsPerPage: string;
    previous: string;
    next: string;
    firstShort: string;
    lastShort: string;
    previousPage: string;
    nextPage: string;
  };
  table: {
    empty: string;
    loading: string;
    /** `{0}`: column. */
    sortBy: string;
    selectAll: string;
    /** {0}: text of the first column or row number. */
    selectRow: string;
    actions: string;
    search: string;
    /** `{0}`: column. */
    filterBy: string;
    clearFilter: string;
    applyFilter: string;
    all: string;
    condition: string;
    /** `{0}`: text of the first column or row number. */
    details: string;
    detailsColumn: string;
    /** `{0}`: text of the first column or row number. */
    editRow: string;
    /** `{0}`: text of the first column or row number. */
    saveRow: string;
    /** `{0}`: text of the first column or row number. */
    cancelEdit: string;
    /** `{0}`: number of rows. */
    groupCount: string;
    /** `{0}`: column. */
    resizeColumn: string;
    /** `{0}`: text of the first column or row number. */
    moveRow: string;
    /** `{0}`: column or row, `{1}`: new position, `{2}`: total. */
    moved: string;
    moveHint: string;
    matchContains: string;
    matchNotContains: string;
    matchStartsWith: string;
    matchEndsWith: string;
    matchEquals: string;
    matchNotEquals: string;
    matchLt: string;
    matchLte: string;
    matchGt: string;
    matchGte: string;
  };
  gallery: {
    gallery: string;
    /** `{0}`: position, `{1}`: total. */
    imageOf: string;
    previous: string;
    next: string;
    thumbnails: string;
    fullScreen: string;
    close: string;
    play: string;
    pause: string;
  };
  compare: {
    position: string;
    before: string;
    after: string;
  };
  terminal: {
    terminal: string;
    command: string;
    /** `{0}`: command. */
    notFound: string;
  };
  chat: {
    messages: string;
    message: string;
    send: string;
    you: string;
    /** `{0}`: name. */
    typing: string;
    attach: string;
  };
  ai: {
    pending: string;
    inProgress: string;
    completed: string;
    failed: string;
    thinking: string;
    thought: string;
    /** `{0}`: duration. */
    thoughtFor: string;
    /** `{0}`: seconds. */
    seconds: string;
    /** `{0}`: tool or command. */
    running: string;
    /** `{0}`: tool or command. */
    ran: string;
    /** `{0}`: tool or command. */
    runFailed: string;
    /** `{0}`: tool or command. */
    runDenied: string;
    /** `{0}`: tool or command. */
    awaitingApproval: string;
    input: string;
    output: string;
    error: string;
    approve: string;
    deny: string;
    approved: string;
    denied: string;
    usedSource: string;
    /** `{0}`: number of sources. */
    usedSources: string;
    opensInNewTab: string;
    previousSource: string;
    nextSource: string;
    /** `{0}`: position, `{1}`: total. */
    sourceOf: string;
    /** `{0}`: site. */
    citation: string;
    /** `{0}`: number of other sources. */
    moreSources: string;
    suggestions: string;
    /** `{0}`: steps done, `{1}`: total. */
    stepsDone: string;
    /** `{0}`: number of items. */
    toDo: string;
    /** `{0}`: number of items. */
    doneCount: string;
    restore: string;
    checkpoint: string;
    context: string;
    /** `{0}`: percentage. */
    contextUsed: string;
    contextUsage: string;
    /** `{0}`: used tokens, `{1}`: limit. */
    tokensOf: string;
    inputTokens: string;
    outputTokens: string;
    reasoningTokens: string;
    cachedTokens: string;
    cost: string;
    /** `{0}`: error type. */
    stackFailed: string;
    /** `{0}`: number of frames. */
    internalFrames: string;
    copyError: string;
    /** `{0}`: number of tests. */
    ranTests: string;
    /** `{0}`: failed tests. */
    testsFailed: string;
    /** `{0}`: skipped tests. */
    testsSkipped: string;
    /** `{0}`: number of tests. */
    testCount: string;
    passed: string;
    skipped: string;
    promptPlaceholder: string;
    send: string;
    stop: string;
    attach: string;
    /** `{0}`: file name. */
    removeAttachment: string;
    attachments: string;
    scrollToBottom: string;
    copy: string;
    copied: string;
    retry: string;
    edit: string;
    goodResponse: string;
    badResponse: string;
    assistant: string;
    result: string;
    model: string;
    tools: string;
  };
  imageEditor: {
    editor: string;
    rotateLeft: string;
    rotateRight: string;
    flipHorizontal: string;
    flipVertical: string;
    crop: string;
    applyCrop: string;
    cancelCrop: string;
    brightness: string;
    contrast: string;
    saturation: string;
    grayscale: string;
    zoom: string;
    reset: string;
    undo: string;
    redo: string;
    download: string;
    cropArea: string;
  };
  pdfViewer: {
    toolbar: string;
    thumbnails: string;
    /** `{0}`: page number. */
    page: string;
    pageNumber: string;
    /** `{0}`: total pages. */
    ofPages: string;
    previousPage: string;
    nextPage: string;
    rotateLeft: string;
    rotateRight: string;
    zoomIn: string;
    zoomOut: string;
    zoom: string;
    fitWidth: string;
    fitPage: string;
    loading: string;
    loadError: string;
    pages: string;
  };
  /** Messages for the validation errors of the form fields. */
  chart: {
    /** Role description read by screen readers. */
    chart: string;
    /** `{0}`: the title of the chart. */
    data: string;
    /** `{0}`: the name of the series. */
    toggle: string;
    total: string;
    change: string;
    range: string;
    size: string;
    share: string;
    value: string;
    group: string;
    open: string;
    high: string;
    low: string;
    close: string;
    hint: string;
  };
  chart3d: {
    /** Keys of the 3D charts, read by screen readers. */
    hint: string;
    /** Shown when the browser cannot draw in 3D. */
    unsupported: string;
    zoomIn: string;
    zoomOut: string;
    reset: string;
  };
  functionPlot: {
    hint: string;
    zoomIn: string;
    zoomOut: string;
    reset: string;
  };
  /** Errors of a math expression. `{0}`: the token at fault; `{1}`: its position, from 1. */
  math: {
    empty: string;
    unexpected: string;
    end: string;
    unknown: string;
    arguments: string;
    notFunction: string;
  };
  diagram: {
    /** Role description of the diagram, read by screen readers. */
    diagram: string;
    node: string;
    connection: string;
    hint: string;
    readonlyHint: string;
    controls: string;
    select: string;
    pan: string;
    connect: string;
    zoomIn: string;
    zoomOut: string;
    /** `{0}`: the zoom, as a percent. */
    zoom: string;
    fit: string;
    duplicate: string;
    delete: string;
    undo: string;
    redo: string;
    /** `{0}`: the source node, `{1}`: the target node. */
    edge: string;
    /** `{0}`: the names of the target nodes. */
    outgoing: string;
    /** `{0}`: the names of the source nodes. */
    incoming: string;
    /** `{0}`: the title of the diagram. */
    data: string;
    source: string;
    target: string;
    label: string;
    /** `{0}`: the node; `{1}`, `{2}`: its position. */
    moved: string;
    /** `{0}`: the source node. */
    connecting: string;
    /** `{0}`: the source node, `{1}`: the target node. */
    connected: string;
    /** `{0}`: the source node, `{1}`: the target node. */
    refused: string;
    cancelled: string;
    /** `{0}`: the number of items. */
    deleted: string;
    /** `{0}`: the number of items. */
    duplicated: string;
    undone: string;
    redone: string;
    arranged: string;
    /** `{0}`: the name of the lane. */
    inLane: string;
    rename: string;
    /** Field that edits the name of a node or a connection. */
    name: string;
    /** `{0}`: the new name. */
    renamed: string;
    updated: string;
    type: string;
    line: string;
    curve: string;
    steps: string;
    straight: string;
    pattern: string;
    solid: string;
    dashed: string;
    animated: string;
    /** Toolbar over a selected connection. */
    edgeToolbar: string;
    direction: string;
    forward: string;
    backward: string;
    both: string;
    none: string;
    resetShape: string;
    cardinality: string;
    oneToOne: string;
    oneToMany: string;
    oneToZeroOrMany: string;
    manyToMany: string;
    /** `{0}`: the node; `{1}`, `{2}`: its width and height. */
    resized: string;
  };
  spreadsheet: {
    grid: string;
    description: string;
    toolbar: string;
    nameBox: string;
    formula: string;
    functions: string;
    undo: string;
    redo: string;
    bold: string;
    italic: string;
    underline: string;
    strike: string;
    textColor: string;
    fillColor: string;
    resetColor: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    wrap: string;
    merge: string;
    unmerge: string;
    borders: string;
    bordersAll: string;
    bordersOuter: string;
    bordersBottom: string;
    bordersNone: string;
    numberFormat: string;
    formatGeneral: string;
    formatNumber: string;
    formatCurrency: string;
    formatPercent: string;
    formatDate: string;
    formatDateTime: string;
    formatText: string;
    decreaseDecimals: string;
    increaseDecimals: string;
    freeze: string;
    freezeNone: string;
    /** `{0}`: the row number. */
    freezeRows: string;
    /** `{0}`: the column letter. */
    freezeColumns: string;
    freezeFirstRow: string;
    filter: string;
    addFilter: string;
    removeFilter: string;
    /** `{0}`: the column letter. */
    filterColumn: string;
    sortAscending: string;
    sortDescending: string;
    search: string;
    selectAllValues: string;
    emptyValue: string;
    apply: string;
    clearFilter: string;
    cut: string;
    copy: string;
    paste: string;
    pasteValues: string;
    insertRowAbove: string;
    insertRowBelow: string;
    insertColumnLeft: string;
    insertColumnRight: string;
    /** `{0}`: how many rows. */
    deleteRows: string;
    /** `{0}`: how many columns. */
    deleteColumns: string;
    clearContents: string;
    cellMenu: string;
    sheets: string;
    addSheet: string;
    /** `{0}`: the number of the new sheet. */
    sheetName: string;
    /** `{0}`: the name of the sheet. */
    sheetOptions: string;
    renameSheet: string;
    duplicateSheet: string;
    deleteSheet: string;
    /** `{0}`: the name of the sheet. */
    deleteSheetNamed: string;
    /** `{0}`: the name of the sheet. */
    sheetDeleted: string;
    newWorkbook: string;
    newWorkbookDone: string;
    moveLeft: string;
    moveRight: string;
    /** `{0}`: the name of the sheet. */
    copyOf: string;
    sheetNameTaken: string;
    file: string;
    exportCsv: string;
    exportXlsx: string;
    importFile: string;
    importFailed: string;
    sum: string;
    average: string;
    count: string;
    summary: string;
    /** `{0}`: the column letter. */
    resizeColumn: string;
    /** `{0}`: the row number. */
    resizeRow: string;
    fillHandle: string;
    readonlyCell: string;
    /** `{0}`: the allowed values. */
    invalidList: string;
    invalidNumber: string;
    invalidInteger: string;
    invalidDate: string;
    /** `{0}`: the lowest value, `{1}`: the highest. */
    invalidRange: string;
    /** `{0}`: the range. */
    copied: string;
    /** `{0}`: the range. */
    cutDone: string;
    /** `{0}`: the range. */
    pasted: string;
    /** `{0}`: the range. */
    filled: string;
    sorted: string;
    /** `{0}`: how many rows are shown. */
    filtered: string;
    undone: string;
    redone: string;
    /** `{0}`: the range. */
    selected: string;
    /** `{0}`: the formula. */
    formulaOf: string;
    clipboardBlocked: string;
    /** `{0}`: the file name. */
    imported: string;
    dataValidation: string;
  };
  validation: {
    required: string;
    /** `{0}`: minimum number of characters. */
    minLength: string;
    /** `{0}`: maximum number of characters. */
    maxLength: string;
    /** `{0}`: minimum value. */
    min: string;
    /** `{0}`: maximum value. */
    max: string;
    email: string;
    pattern: string;
    /** A mask with empty positions (`cyrInputMask`). */
    incomplete: string;
    passwordRequirements: string;
    /** Error without its own message or a known validator. */
    invalid: string;
  };
}

export type CyrTextsOverride = { [Group in keyof CyrTexts]?: Partial<CyrTexts[Group]> };

export const CYR_TEXTS_ES: CyrTexts = {
  common: {
    clear: 'Limpiar',
    close: 'Cerrar',
    confirm: 'Confirmar',
    cancel: 'Cancelar',
    loading: 'Cargando',
    search: 'Buscar',
    select: 'Seleccionar',
    previous: 'Anterior',
    next: 'Siguiente',
    expand: 'Expandir',
    collapse: 'Contraer',
    remove: 'Quitar',
    removeItem: 'Quitar {0}',
    moreActions: 'Más acciones',
    noResults: 'Sin resultados',
    noOptions: 'Sin opciones disponibles',
    noItems: 'Sin elementos',
    breadcrumb: 'Miga de pan',
    scrollTop: 'Volver arriba',
    notifications: 'Notificaciones',
    menu: 'Menú',
    steps: 'Pasos',
    completed: 'completado',
    movedBefore: '{0} movido antes de {1}',
    movedAfter: '{0} movido después de {1}',
    movedInside: '{0} movido dentro de {1}',
    pdfDocument: 'Documento PDF',
    openInNewTab: 'Abrir en una pestaña nueva',
    download: 'Descargar',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'No se pudo copiar',
    code: 'Código',
    resize: 'Cambiar tamaño',
    uploading: 'Subiendo…',
    processing: 'Procesando…',
    uploadFailed: 'Error al subir',
    readyToUpload: 'Listo para subir',
    retry: 'Reintentar',
    toggleSidebar: 'Mostrar u ocultar la barra lateral',
    navigation: 'Navegación',
  },
  countdown: {
    days: 'días',
    hours: 'horas',
    minutes: 'minutos',
    seconds: 'segundos',
    day: 'día',
    hour: 'hora',
    minute: 'minuto',
    second: 'segundo',
  },
  viewer3d: {
    loading: 'Cargando modelo…',
    error: 'No se pudo cargar el modelo',
    unsupported: 'Este navegador no puede mostrar gráficos 3D',
    reset: 'Restablecer vista',
    autoRotate: 'Girar automáticamente',
    inspector: 'Inspector',
    scene: 'Escena',
    stats: 'Datos del modelo',
    nodes: 'Nodos',
    meshes: 'Mallas',
    triangles: 'Triángulos',
    vertices: 'Vértices',
    materials: 'Materiales',
    textures: 'Texturas',
    show: 'Mostrar {0}',
    select: 'Seleccionar {0}',
    hint: 'Arrastre para girar, use la rueda para acercar y Mayús + arrastrar para desplazar. Con el foco: flechas para girar, Mayús + flechas para desplazar, + y - para acercar, 0 para restablecer. Con puntos de interés: Re Pág y Av Pág para recorrerlos, Escape para cerrar.',
    ignored: 'Se dibuja sin: {0}',
    annotations: 'Puntos de interés',
    previous: 'Punto anterior',
    next: 'Punto siguiente',
    close: 'Cerrar punto',
    point: '{0}. {1}',
    counter: '{0} de {1}',
  },
  image: {
    preview: 'Ver imagen ampliada',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    reset: 'Tamaño original',
    error: 'No se pudo cargar la imagen',
    panorama: 'imagen 360°',
    view360: 'Arrastre o use las flechas para mirar alrededor; más y menos acercan y alejan, y 0 vuelve al inicio.',
  },
  video: {
    play: 'Reproducir',
    pause: 'Pausar',
    replay: 'Volver a reproducir',
    mute: 'Silenciar',
    unmute: 'Activar sonido',
    volume: 'Volumen',
    seek: 'Posición del video',
    timeOf: '{0} de {1}',
    captions: 'Subtítulos',
    speed: 'Velocidad de reproducción',
    pictureInPicture: 'Ventana flotante',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    remainingTime: 'Tiempo restante',
    settings: 'Configuración',
    ambientMode: 'Modo ambiente',
    normalSpeed: 'Normal',
    off: 'Desactivados',
    theater: 'Modo cine',
    exitTheater: 'Salir del modo cine',
    view360: 'Video 360°. Arrastre o use las flechas para mirar alrededor; más y menos acercan y alejan, y 0 vuelve al centro.',
    error: 'No se pudo cargar el video',
  },
  notificationCenter: {
    title: 'Notificaciones',
    trigger: 'Notificaciones, {0} sin leer',
    markAllRead: 'Marcar todo como leído',
    markRead: 'Marcar como leída',
    remove: 'Quitar notificación',
    empty: 'No hay notificaciones',
    emptyDescription: 'Las novedades aparecerán aquí.',
    unread: 'Sin leer',
  },
  kanban: {
    instructions:
      'Pulse Espacio para tomar una tarjeta, las flechas arriba y abajo para moverla en su columna, las flechas a los lados para llevarla a otra columna y Espacio para soltarla. Escape cancela.',
    grabbed: '{0} tomada en {1}. Posición {2} de {3}.',
    moved: '{0}, posición {1} de {2}.',
    dropped: '{0} soltada en {1}, posición {2} de {3}.',
    cancelled: 'Movimiento cancelado. {0} vuelve a {1}, posición {2}.',
    empty: 'Sin tarjetas',
    limit: '{0} de {1}',
    overLimit: 'Supera el límite',
    collapse: 'Contraer {0}',
    expand: 'Expandir {0}',
  },
  sortableList: {
    instructions: 'Pulse Espacio para tomar un elemento, las flechas para moverlo y Espacio para soltarlo. Escape cancela.',
    grabbed: '{0} tomado. Posición {1} de {2}.',
    moved: 'Posición {0} de {1}.',
    dropped: '{0} soltado en la posición {1} de {2}.',
    cancelled: 'Movimiento cancelado. {0} vuelve a la posición {1}.',
  },
  tableOfContents: {
    title: 'En esta página',
  },
  mention: {
    empty: 'Sin coincidencias',
    results: '{0} sugerencias',
  },
  options: {
    loading: 'Cargando…',
    selectAll: 'Seleccionar todo',
    unselectAll: 'Quitar todo',
    filter: 'Filtrar opciones',
    filterPlaceholder: 'Buscar...',
    showSuggestions: 'Mostrar sugerencias',
    noMatches: 'Sin coincidencias.',
    noneSelected: 'Ninguna opción seleccionada',
    resultsAvailable: '{0} resultados disponibles',
    selectedCount: '{0} opciones seleccionadas',
  },
  calendar: {
    today: 'Hoy',
    day: 'Día',
    week: 'Semana',
    month: 'Mes',
    days: '7 días',
    year: 'Año',
    agenda: 'Agenda',
    showWeekends: 'Mostrar fines de semana',
    noEvents: 'No hay eventos en estos días.',
    view: 'Vista',
    allDay: 'Todo el día',
    more: '{0} más',
    eventCount: '{0} eventos',
    slot: '{0}, {1}, libre',
    keyboardHint: 'Flechas para recorrer los horarios, Intro para elegir uno. En un evento, Alt y las flechas lo mueven; con Mayús, cambian su duración.',
    moved: '{0} pasó a {1}',
  },
  datepicker: {
    placeholder: 'DD/MM/AAAA',
    choose: 'Elegir fecha',
    chooseWithValue: 'Elegir fecha, {0}',
    today: 'Hoy',
    chooseMonth: 'Elegir mes',
    chooseYear: 'Elegir año',
    years: 'Años',
    previousDecade: 'Década anterior',
    previousYear: 'Año anterior',
    previousMonth: 'Mes anterior',
    nextDecade: 'Década siguiente',
    nextYear: 'Año siguiente',
    nextMonth: 'Mes siguiente',
    months: 'Meses',
    nextHour: 'Hora siguiente',
    previousHour: 'Hora anterior',
    nextMinute: 'Minuto siguiente',
    previousMinute: 'Minuto anterior',
    nextSecond: 'Segundo siguiente',
    previousSecond: 'Segundo anterior',
  },
  dialog: {
    minimize: 'Minimizar',
    maximize: 'Maximizar',
  },
  number: {
    increment: 'Incrementar',
    decrement: 'Decrementar',
  },
  password: {
    prompt: 'Ingrese una contraseña',
    weak: 'Débil',
    medium: 'Media',
    strong: 'Fuerte',
    show: 'Mostrar contraseña',
    hide: 'Ocultar contraseña',
    requirements: 'Requisitos de la contraseña',
    minLength: 'Al menos {0} caracteres',
    lowercase: 'Una letra minúscula',
    uppercase: 'Una letra mayúscula',
    number: 'Un número',
    met: 'cumplido',
    unmet: 'pendiente',
    requirementsMet: '{0} de {1} requisitos cumplidos',
  },
  color: {
    choose: 'Elegir color {0}',
    area: 'Área de color',
    saturation: 'Saturación y brillo',
    saturationValue: '{0}% de saturación',
    saturationSlider: 'Saturación',
    brightness: 'Brillo',
    brightnessValue: '{0}% de brillo',
    hue: 'Matiz',
    hueValue: '{0} grados',
    alpha: 'Transparencia',
    alphaValue: '{0}% de opacidad',
    eyeDropper: 'Tomar un color de la pantalla',
    format: 'Formato de color',
    value: 'Valor del color',
  },
  otp: {
    character: 'Carácter {0}',
    allSelected: 'Todos los caracteres seleccionados',
  },
  textEditor: {
    toolbar: 'Formato de texto',
    blockStyle: 'Estilo de bloque',
    paragraph: 'Párrafo',
    heading1: 'Título 1',
    heading2: 'Título 2',
    heading3: 'Título 3',
    bold: 'Negrita',
    italic: 'Cursiva',
    underline: 'Subrayado',
    strike: 'Tachado',
    code: 'Código',
    textColor: 'Color del texto',
    highlight: 'Resaltado',
    bulletList: 'Lista con viñetas',
    orderedList: 'Lista numerada',
    blockquote: 'Cita',
    taskList: 'Lista de tareas',
    codeBlock: 'Bloque de código',
    alignLeft: 'Alinear a la izquierda',
    alignCenter: 'Centrar',
    alignRight: 'Alinear a la derecha',
    alignJustify: 'Justificar',
    link: 'Enlace',
    linkUrl: 'URL del enlace',
    applyLink: 'Aplicar',
    removeLink: 'Quitar enlace',
    cancel: 'Cancelar',
    divider: 'Línea horizontal',
    clear: 'Quitar formato',
    undo: 'Deshacer',
    redo: 'Rehacer',
  },
  signaturePad: {
    signature: 'Firma',
    placeholder: 'Firme aquí',
    undo: 'Deshacer el último trazo',
    clear: 'Borrar la firma',
  },
  rating: {
    star: '{0} estrella',
    stars: '{0} estrellas',
  },
  carousel: {
    carousel: 'Carrusel',
    slide: 'diapositiva',
    slideLabel: '{0} de {1}',
    goToSlide: 'Ir a la diapositiva {0}',
    previousSlide: 'Diapositiva anterior',
    nextSlide: 'Diapositiva siguiente',
    play: 'Iniciar reproducción automática',
    pause: 'Pausar reproducción automática',
    pagination: 'Elegir diapositiva',
  },
  slider: {
    minimum: 'Mínimo',
    maximum: 'Máximo',
  },
  fileUpload: {
    drop: 'Arrastre archivos aquí o selecciónelos desde el equipo.',
    choose: 'Elegir archivos',
    upload: 'Subir',
    cancel: 'Cancelar',
    noFile: 'Ningún archivo elegido',
    progress: 'Progreso de la subida',
    pending: 'Archivos pendientes',
    completed: 'Archivos subidos',
    uploaded: 'Subida completa',
    failed: 'La subida falló',
    queuedOne: '1 archivo listo para subir',
    queued: '{0} archivos listos para subir',
    invalidTypeSummary: '{0}: tipo de archivo no válido,',
    invalidTypeDetail: 'tipos permitidos: {0}.',
    invalidSizeSummary: '{0}: tamaño de archivo no válido,',
    invalidSizeDetail: 'el tamaño máximo es {0}.',
    invalidLimitSummary: 'Se superó la cantidad máxima de archivos,',
    invalidLimitDetail: 'el límite es {0}.',
  },
  pickList: {
    moveAllToTarget: 'Mover todo a la lista de destino',
    moveAllToSource: 'Mover todo a la lista de origen',
    moveToTarget: 'Mover a la lista de destino',
    moveToSource: 'Mover a la lista de origen',
    moveTop: 'Mover al principio',
    moveUp: 'Subir',
    moveDown: 'Bajar',
    moveBottom: 'Mover al final',
    source: 'Origen',
    target: 'Destino',
    filter: 'Buscar',
    empty: 'Sin elementos',
    emptyFilter: 'Sin resultados',
    moved: '{0} elementos movidos.',
    reordered: 'Orden actualizado.',
  },
  paginator: {
    label: 'Paginación',
    first: 'Primera página',
    last: 'Última página',
    page: 'Página {0}',
    range: '{0}–{1} de {2}',
    rowsPerPage: 'Filas por página',
    previous: 'Anterior',
    next: 'Siguiente',
    firstShort: 'Primera',
    lastShort: 'Última',
    previousPage: 'Página anterior',
    nextPage: 'Página siguiente',
  },
  table: {
    empty: 'Sin resultados.',
    loading: 'Cargando…',
    sortBy: 'Ordenar por {0}',
    selectAll: 'Seleccionar todas las filas',
    selectRow: 'Seleccionar {0}',
    actions: 'Acciones',
    search: 'Buscar',
    filterBy: 'Filtrar {0}',
    clearFilter: 'Limpiar',
    applyFilter: 'Aplicar',
    all: 'Todos',
    condition: 'Condición',
    details: 'Detalles de {0}',
    detailsColumn: 'Detalles',
    editRow: 'Editar {0}',
    saveRow: 'Guardar {0}',
    cancelEdit: 'Cancelar edición de {0}',
    groupCount: '{0} filas',
    resizeColumn: 'Cambiar ancho de {0}',
    moveRow: 'Mover {0}',
    moved: '{0}: posición {1} de {2}',
    moveHint: 'Use las flechas arriba y abajo para mover la fila.',
    matchContains: 'Contiene',
    matchNotContains: 'No contiene',
    matchStartsWith: 'Empieza con',
    matchEndsWith: 'Termina con',
    matchEquals: 'Es igual a',
    matchNotEquals: 'No es igual a',
    matchLt: 'Menor que',
    matchLte: 'Menor o igual que',
    matchGt: 'Mayor que',
    matchGte: 'Mayor o igual que',
  },
  gallery: {
    gallery: 'Galería',
    imageOf: 'Imagen {0} de {1}',
    previous: 'Imagen anterior',
    next: 'Imagen siguiente',
    thumbnails: 'Miniaturas',
    fullScreen: 'Ver en pantalla completa',
    close: 'Cerrar',
    play: 'Reproducir',
    pause: 'Pausar',
  },
  compare: {
    position: 'Posición de la comparación',
    before: 'Antes',
    after: 'Después',
  },
  terminal: {
    terminal: 'Terminal',
    command: 'Comando',
    notFound: 'Comando no encontrado: {0}',
  },
  chat: {
    messages: 'Mensajes',
    message: 'Mensaje',
    send: 'Enviar',
    you: 'Tú',
    typing: '{0} está escribiendo…',
    attach: 'Adjuntar archivo',
  },
  ai: {
    pending: 'Pendiente',
    inProgress: 'En curso',
    completed: 'Completado',
    failed: 'Con error',
    thinking: 'Pensando…',
    thought: 'Razonamiento',
    thoughtFor: 'Pensó durante {0}',
    seconds: '{0} s',
    running: 'Ejecutando {0}',
    ran: 'Se ejecutó {0}',
    runFailed: 'No se pudo ejecutar {0}',
    runDenied: 'Se rechazó {0}',
    awaitingApproval: 'Esperando aprobación para {0}',
    input: 'Entrada',
    output: 'Resultado',
    error: 'Error',
    approve: 'Aprobar',
    deny: 'Rechazar',
    approved: 'Aprobado',
    denied: 'Rechazado',
    usedSource: 'Se usó 1 fuente',
    usedSources: 'Se usaron {0} fuentes',
    opensInNewTab: '(se abre en una pestaña nueva)',
    previousSource: 'Fuente anterior',
    nextSource: 'Fuente siguiente',
    sourceOf: '{0} de {1}',
    citation: 'Cita: {0}',
    moreSources: '+{0}',
    suggestions: 'Sugerencias',
    stepsDone: '{0} de {1} hechos',
    toDo: 'Pendientes: {0}',
    doneCount: 'Completados: {0}',
    restore: 'Restaurar',
    checkpoint: 'Punto de control',
    context: 'Contexto',
    contextUsed: '{0} % del contexto',
    contextUsage: 'Contexto usado',
    tokensOf: '{0} de {1} tokens',
    inputTokens: 'Entrada',
    outputTokens: 'Salida',
    reasoningTokens: 'Razonamiento',
    cachedTokens: 'En caché',
    cost: 'Costo',
    stackFailed: 'Falló: {0}',
    internalFrames: 'Marcos internos: {0}',
    copyError: 'Copiar el error',
    ranTests: 'Pruebas ejecutadas: {0}',
    testsFailed: 'con error: {0}',
    testsSkipped: 'omitidas: {0}',
    testCount: 'Pruebas: {0}',
    passed: 'Correcta',
    skipped: 'Omitida',
    promptPlaceholder: 'Escriba un mensaje…',
    send: 'Enviar',
    stop: 'Detener',
    attach: 'Adjuntar archivos',
    removeAttachment: 'Quitar {0}',
    attachments: 'Adjuntos',
    scrollToBottom: 'Ir al último mensaje',
    copy: 'Copiar',
    copied: 'Copiado',
    retry: 'Volver a generar',
    edit: 'Editar',
    goodResponse: 'Buena respuesta',
    badResponse: 'Mala respuesta',
    assistant: 'Asistente',
    result: 'Resultado',
    model: 'Modelo',
    tools: 'Herramientas',
  },
  imageEditor: {
    editor: 'Editor de imágenes',
    rotateLeft: 'Girar a la izquierda',
    rotateRight: 'Girar a la derecha',
    flipHorizontal: 'Voltear horizontalmente',
    flipVertical: 'Voltear verticalmente',
    crop: 'Recortar',
    applyCrop: 'Aplicar recorte',
    cancelCrop: 'Cancelar recorte',
    brightness: 'Brillo',
    contrast: 'Contraste',
    saturation: 'Saturación',
    grayscale: 'Escala de grises',
    zoom: 'Zoom',
    reset: 'Restablecer',
    undo: 'Deshacer',
    redo: 'Rehacer',
    download: 'Descargar',
    cropArea: 'Área de recorte',
  },
  pdfViewer: {
    toolbar: 'Controles del documento',
    thumbnails: 'Miniaturas',
    page: 'Página {0}',
    pageNumber: 'Número de página',
    ofPages: 'de {0}',
    previousPage: 'Página anterior',
    nextPage: 'Página siguiente',
    rotateLeft: 'Girar a la izquierda',
    rotateRight: 'Girar a la derecha',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    zoom: 'Zoom',
    fitWidth: 'Ajustar al ancho',
    fitPage: 'Ajustar a la página',
    loading: 'Cargando documento…',
    loadError: 'No se pudo cargar el documento.',
    pages: 'Páginas',
  },
  chart: {
    chart: 'gráfico',
    data: 'Datos de {0}',
    toggle: 'Mostrar u ocultar {0}',
    total: 'Total',
    change: 'Cambio',
    range: 'Rango',
    size: 'Tamaño',
    share: 'Porcentaje',
    value: 'Valor',
    group: 'Grupo',
    open: 'Apertura',
    high: 'Máximo',
    low: 'Mínimo',
    close: 'Cierre',
    hint: 'Use las flechas para recorrer los datos.',
  },
  chart3d: {
    hint: 'Use las flechas para recorrer los datos, Mayús + flechas para girar el gráfico, + y - para acercar o alejar, y 0 para volver a la vista inicial.',
    unsupported: 'Este navegador no puede dibujar gráficos 3D. Los datos están disponibles como tabla para lectores de pantalla.',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    reset: 'Volver a la vista inicial',
  },
  functionPlot: {
    hint: 'Use las flechas izquierda y derecha para mover el cursor sobre x, Mayús + flechas para desplazar el gráfico, + y - para acercar o alejar, y 0 para volver a la vista inicial.',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    reset: 'Volver a la vista inicial',
  },
  math: {
    empty: 'Escriba una expresión.',
    unexpected: 'No se esperaba "{0}" en la posición {1}.',
    end: 'La expresión termina antes de tiempo.',
    unknown: 'El nombre "{0}" no existe (posición {1}).',
    arguments: 'La cantidad de argumentos de {0} no es válida, o le faltan los paréntesis.',
    notFunction: '"{0}" no es una función (posición {1}).',
  },
  diagram: {
    diagram: 'diagrama',
    node: 'nodo',
    connection: 'conexión',
    hint: 'Use la rueda para acercar, Mayús + rueda para desplazar, las flechas para recorrer los nodos y las conexiones, Mayús + flechas para mover un nodo, Ctrl + Mayús + flechas para cambiar su tamaño, C para conectarlo con otro, F2 o doble clic para cambiar el nombre, Supr para eliminar, Ctrl + Z para deshacer y Ctrl + Y para rehacer.',
    readonlyHint: 'Use las flechas para recorrer los nodos y las conexiones, e Intro para abrir uno.',
    controls: 'Controles del diagrama',
    select: 'Seleccionar',
    pan: 'Mover la vista',
    connect: 'Conectar',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    zoom: 'Zoom: {0}. Volver al 100 %',
    fit: 'Ajustar a la vista',
    duplicate: 'Duplicar',
    delete: 'Eliminar',
    undo: 'Deshacer',
    redo: 'Rehacer',
    edge: 'De {0} a {1}',
    outgoing: 'Hacia {0}',
    incoming: 'Desde {0}',
    data: 'Conexiones de {0}',
    source: 'Origen',
    target: 'Destino',
    label: 'Etiqueta',
    moved: '{0} movido a {1}, {2}',
    connecting: 'Conectando {0}. Elija el destino con las flechas y pulse Intro, o Escape para cancelar.',
    connected: '{0} conectado con {1}',
    refused: 'No se puede conectar {0} con {1}',
    cancelled: 'Conexión cancelada',
    deleted: 'Elementos eliminados: {0}',
    duplicated: 'Elementos duplicados: {0}',
    undone: 'Cambio deshecho',
    redone: 'Cambio rehecho',
    arranged: 'Diagrama ordenado',
    inLane: 'Carril {0}',
    rename: 'Cambiar nombre',
    name: 'Nombre',
    renamed: 'Nombre cambiado a {0}',
    updated: 'Conexión actualizada',
    type: 'Tipo',
    line: 'Línea',
    curve: 'Curva',
    steps: 'Escalones',
    straight: 'Recta',
    pattern: 'Trazo',
    solid: 'Continuo',
    dashed: 'Discontinuo',
    animated: 'Animado',
    edgeToolbar: 'Conexiones seleccionadas',
    direction: 'Sentido',
    forward: 'Flecha hacia el destino',
    backward: 'Flecha hacia el origen',
    both: 'Flechas en los dos sentidos',
    none: 'Sin flechas',
    resetShape: 'Restablecer la forma',
    cardinality: 'Cardinalidad',
    oneToOne: 'Uno a uno',
    oneToMany: 'Uno a muchos',
    oneToZeroOrMany: 'Uno a cero o muchos',
    manyToMany: 'Muchos a muchos',
    resized: '{0} con tamaño {1} × {2}',
  },
  spreadsheet: {
    grid: 'Hoja de cálculo',
    description: 'Hoja de cálculo. Las flechas mueven, Enter o F2 editan y al escribir se reemplaza la celda.',
    toolbar: 'Herramientas de la hoja',
    nameBox: 'Dirección de celda',
    formula: 'Fórmula',
    functions: 'Funciones',
    undo: 'Deshacer',
    redo: 'Rehacer',
    bold: 'Negrita',
    italic: 'Cursiva',
    underline: 'Subrayado',
    strike: 'Tachado',
    textColor: 'Color de texto',
    fillColor: 'Color de relleno',
    resetColor: 'Restablecer',
    alignLeft: 'Alinear a la izquierda',
    alignCenter: 'Centrar',
    alignRight: 'Alinear a la derecha',
    wrap: 'Ajustar texto',
    merge: 'Combinar celdas',
    unmerge: 'Separar celdas',
    borders: 'Bordes',
    bordersAll: 'Todos los bordes',
    bordersOuter: 'Bordes externos',
    bordersBottom: 'Borde inferior',
    bordersNone: 'Sin bordes',
    numberFormat: 'Formato de número',
    formatGeneral: 'General',
    formatNumber: 'Número',
    formatCurrency: 'Moneda',
    formatPercent: 'Porcentaje',
    formatDate: 'Fecha',
    formatDateTime: 'Fecha y hora',
    formatText: 'Texto sin formato',
    decreaseDecimals: 'Menos decimales',
    increaseDecimals: 'Más decimales',
    freeze: 'Inmovilizar',
    freezeNone: 'Movilizar todo',
    freezeRows: 'Inmovilizar hasta la fila {0}',
    freezeColumns: 'Inmovilizar hasta la columna {0}',
    freezeFirstRow: 'Inmovilizar la primera fila',
    filter: 'Filtro',
    addFilter: 'Crear un filtro',
    removeFilter: 'Quitar el filtro',
    filterColumn: 'Filtrar la columna {0}',
    sortAscending: 'Ordenar de la A a la Z',
    sortDescending: 'Ordenar de la Z a la A',
    search: 'Buscar',
    selectAllValues: 'Seleccionar todo',
    emptyValue: '(Vacías)',
    apply: 'Aplicar',
    clearFilter: 'Borrar el filtro',
    cut: 'Cortar',
    copy: 'Copiar',
    paste: 'Pegar',
    pasteValues: 'Pegar solo valores',
    insertRowAbove: 'Insertar fila arriba',
    insertRowBelow: 'Insertar fila abajo',
    insertColumnLeft: 'Insertar columna a la izquierda',
    insertColumnRight: 'Insertar columna a la derecha',
    deleteRows: 'Eliminar {0} fila(s)',
    deleteColumns: 'Eliminar {0} columna(s)',
    clearContents: 'Borrar el contenido',
    cellMenu: 'Opciones de celda',
    sheets: 'Hojas',
    addSheet: 'Agregar hoja',
    sheetName: 'Hoja{0}',
    sheetOptions: 'Opciones de {0}',
    renameSheet: 'Cambiar el nombre',
    duplicateSheet: 'Duplicar',
    deleteSheet: 'Eliminar',
    deleteSheetNamed: 'Eliminar {0}',
    sheetDeleted: 'Se eliminó {0}. Ctrl+Z la recupera.',
    newWorkbook: 'Nueva hoja de cálculo',
    newWorkbookDone: 'Hoja de cálculo nueva. Ctrl+Z recupera la anterior.',
    moveLeft: 'Mover a la izquierda',
    moveRight: 'Mover a la derecha',
    copyOf: 'Copia de {0}',
    sheetNameTaken: 'Otra hoja ya tiene este nombre.',
    file: 'Archivo',
    exportCsv: 'Descargar como CSV',
    exportXlsx: 'Descargar como XLSX',
    importFile: 'Importar CSV o XLSX',
    importFailed: 'No se pudo leer el archivo.',
    sum: 'Suma',
    average: 'Promedio',
    count: 'Recuento',
    summary: 'Resumen de la selección',
    resizeColumn: 'Cambiar el ancho de la columna {0}',
    resizeRow: 'Cambiar el alto de la fila {0}',
    fillHandle: 'Controlador de relleno: arrástrelo para extender la selección',
    readonlyCell: 'Esta celda es de solo lectura.',
    invalidList: 'Elija uno de estos valores: {0}.',
    invalidNumber: 'Ingrese un número.',
    invalidInteger: 'Ingrese un número entero.',
    invalidDate: 'Ingrese una fecha.',
    invalidRange: 'Ingrese un valor entre {0} y {1}.',
    copied: 'Se copió {0}.',
    cutDone: 'Se cortó {0}.',
    pasted: 'Se pegó en {0}.',
    filled: 'Se completó {0}.',
    sorted: 'Se ordenó.',
    filtered: 'Filtro aplicado: se muestran {0} filas.',
    undone: 'Se deshizo.',
    redone: 'Se rehízo.',
    selected: 'Se seleccionó {0}.',
    formulaOf: 'Fórmula {0}',
    clipboardBlocked: 'El navegador bloqueó el portapapeles. Use Ctrl+V para pegar.',
    imported: 'Se importó {0}.',
    dataValidation: 'Valores permitidos',
  },
  validation: {
    required: 'Este campo es obligatorio.',
    minLength: 'Debe tener al menos {0} caracteres.',
    maxLength: 'Debe tener como máximo {0} caracteres.',
    min: 'El valor mínimo es {0}.',
    max: 'El valor máximo es {0}.',
    email: 'El email no es válido.',
    pattern: 'El formato no es válido.',
    incomplete: 'El valor está incompleto.',
    passwordRequirements: 'La contraseña no cumple los requisitos.',
    invalid: 'El valor no es válido.',
  },
};

export const CYR_TEXTS_EN: CyrTexts = {
  common: {
    clear: 'Clear',
    close: 'Close',
    confirm: 'Confirm',
    cancel: 'Cancel',
    loading: 'Loading',
    search: 'Search',
    select: 'Select',
    previous: 'Previous',
    next: 'Next',
    expand: 'Expand',
    collapse: 'Collapse',
    remove: 'Remove',
    removeItem: 'Remove {0}',
    moreActions: 'More actions',
    noResults: 'No results',
    noOptions: 'No options available',
    noItems: 'No items',
    breadcrumb: 'Breadcrumb',
    scrollTop: 'Back to top',
    notifications: 'Notifications',
    menu: 'Menu',
    steps: 'Steps',
    completed: 'completed',
    movedBefore: '{0} moved before {1}',
    movedAfter: '{0} moved after {1}',
    movedInside: '{0} moved into {1}',
    pdfDocument: 'PDF document',
    openInNewTab: 'Open in a new tab',
    download: 'Download',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Could not copy',
    code: 'Code',
    resize: 'Resize',
    uploading: 'Uploading…',
    processing: 'Processing…',
    uploadFailed: 'Upload failed',
    readyToUpload: 'Ready to upload',
    retry: 'Retry',
    toggleSidebar: 'Toggle sidebar',
    navigation: 'Navigation',
  },
  countdown: {
    days: 'days',
    hours: 'hours',
    minutes: 'minutes',
    seconds: 'seconds',
    day: 'day',
    hour: 'hour',
    minute: 'minute',
    second: 'second',
  },
  viewer3d: {
    loading: 'Loading model…',
    error: 'The model could not be loaded',
    unsupported: 'This browser cannot show 3D graphics',
    reset: 'Reset view',
    autoRotate: 'Rotate automatically',
    inspector: 'Inspector',
    scene: 'Scene',
    stats: 'Model data',
    nodes: 'Nodes',
    meshes: 'Meshes',
    triangles: 'Triangles',
    vertices: 'Vertices',
    materials: 'Materials',
    textures: 'Textures',
    show: 'Show {0}',
    select: 'Select {0}',
    hint: 'Drag to rotate, use the wheel to zoom and Shift + drag to pan. With the focus: arrows rotate, Shift + arrows pan, + and - zoom, 0 resets. With points of interest: Page Up and Page Down go through them, Escape closes.',
    ignored: 'Drawn without: {0}',
    annotations: 'Points of interest',
    previous: 'Previous point',
    next: 'Next point',
    close: 'Close point',
    point: '{0}. {1}',
    counter: '{0} of {1}',
  },
  image: {
    preview: 'View larger image',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Reset zoom',
    error: 'The image could not be loaded',
    panorama: '360° image',
    view360: 'Drag or use the arrow keys to look around; plus and minus zoom, and 0 goes back to the start.',
  },
  video: {
    play: 'Play',
    pause: 'Pause',
    replay: 'Replay',
    mute: 'Mute',
    unmute: 'Unmute',
    volume: 'Volume',
    seek: 'Video position',
    timeOf: '{0} of {1}',
    captions: 'Captions',
    speed: 'Playback speed',
    pictureInPicture: 'Picture in picture',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    remainingTime: 'Remaining time',
    settings: 'Settings',
    ambientMode: 'Ambient mode',
    normalSpeed: 'Normal',
    off: 'Off',
    theater: 'Theater mode',
    exitTheater: 'Exit theater mode',
    view360: '360° video. Drag or use the arrow keys to look around; plus and minus zoom, and 0 goes back to the center.',
    error: 'The video could not be loaded',
  },
  notificationCenter: {
    title: 'Notifications',
    trigger: 'Notifications, {0} unread',
    markAllRead: 'Mark all as read',
    markRead: 'Mark as read',
    remove: 'Remove notification',
    empty: 'No notifications',
    emptyDescription: 'New activity will show up here.',
    unread: 'Unread',
  },
  kanban: {
    instructions:
      'Press Space to pick up a card, the up and down arrows to move it in its column, the left and right arrows to take it to another column and Space to drop it. Escape cancels.',
    grabbed: '{0} picked up in {1}. Position {2} of {3}.',
    moved: '{0}, position {1} of {2}.',
    dropped: '{0} dropped in {1}, position {2} of {3}.',
    cancelled: 'Move cancelled. {0} goes back to {1}, position {2}.',
    empty: 'No cards',
    limit: '{0} of {1}',
    overLimit: 'Over the limit',
    collapse: 'Collapse {0}',
    expand: 'Expand {0}',
  },
  sortableList: {
    instructions: 'Press Space to pick up an item, the arrows to move it and Space to drop it. Escape cancels.',
    grabbed: '{0} picked up. Position {1} of {2}.',
    moved: 'Position {0} of {1}.',
    dropped: '{0} dropped at position {1} of {2}.',
    cancelled: 'Move cancelled. {0} goes back to position {1}.',
  },
  tableOfContents: {
    title: 'On this page',
  },
  mention: {
    empty: 'No matches',
    results: '{0} suggestions',
  },
  options: {
    loading: 'Loading…',
    selectAll: 'Select all',
    unselectAll: 'Clear all',
    filter: 'Filter options',
    filterPlaceholder: 'Search...',
    showSuggestions: 'Show suggestions',
    noMatches: 'No matches.',
    noneSelected: 'No option selected',
    resultsAvailable: '{0} results available',
    selectedCount: '{0} options selected',
  },
  calendar: {
    today: 'Today',
    day: 'Day',
    week: 'Week',
    month: 'Month',
    days: '7 days',
    year: 'Year',
    agenda: 'Schedule',
    showWeekends: 'Show weekends',
    noEvents: 'No events in these days.',
    view: 'View',
    allDay: 'All day',
    more: '{0} more',
    eventCount: '{0} events',
    slot: '{0}, {1}, free',
    keyboardHint: 'Arrows move through the times, Enter chooses one. On an event, Alt and the arrows move it; with Shift, they change its length.',
    moved: '{0} moved to {1}',
  },
  datepicker: {
    placeholder: 'DD/MM/YYYY',
    choose: 'Choose date',
    chooseWithValue: 'Choose date, {0}',
    today: 'Today',
    chooseMonth: 'Choose month',
    chooseYear: 'Choose year',
    years: 'Years',
    previousDecade: 'Previous decade',
    previousYear: 'Previous year',
    previousMonth: 'Previous month',
    nextDecade: 'Next decade',
    nextYear: 'Next year',
    nextMonth: 'Next month',
    months: 'Months',
    nextHour: 'Next hour',
    previousHour: 'Previous hour',
    nextMinute: 'Next minute',
    previousMinute: 'Previous minute',
    nextSecond: 'Next second',
    previousSecond: 'Previous second',
  },
  dialog: {
    minimize: 'Minimize',
    maximize: 'Maximize',
  },
  number: {
    increment: 'Increment',
    decrement: 'Decrement',
  },
  password: {
    prompt: 'Enter a password',
    weak: 'Weak',
    medium: 'Medium',
    strong: 'Strong',
    show: 'Show password',
    hide: 'Hide password',
    requirements: 'Password requirements',
    minLength: 'At least {0} characters',
    lowercase: 'One lowercase letter',
    uppercase: 'One uppercase letter',
    number: 'One number',
    met: 'met',
    unmet: 'not met',
    requirementsMet: '{0} of {1} requirements met',
  },
  color: {
    choose: 'Choose color {0}',
    area: 'Color area',
    saturation: 'Saturation and brightness',
    saturationValue: '{0}% saturation',
    saturationSlider: 'Saturation',
    brightness: 'Brightness',
    brightnessValue: '{0}% brightness',
    hue: 'Hue',
    hueValue: '{0} degrees',
    alpha: 'Alpha',
    alphaValue: '{0}% opacity',
    eyeDropper: 'Pick a color from the screen',
    format: 'Color format',
    value: 'Color value',
  },
  otp: {
    character: 'Character {0}',
    allSelected: 'All characters selected',
  },
  textEditor: {
    toolbar: 'Text formatting',
    blockStyle: 'Block style',
    paragraph: 'Paragraph',
    heading1: 'Heading 1',
    heading2: 'Heading 2',
    heading3: 'Heading 3',
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strike: 'Strikethrough',
    code: 'Code',
    textColor: 'Text color',
    highlight: 'Highlight',
    bulletList: 'Bullet list',
    orderedList: 'Numbered list',
    blockquote: 'Quote',
    taskList: 'Task list',
    codeBlock: 'Code block',
    alignLeft: 'Align left',
    alignCenter: 'Center',
    alignRight: 'Align right',
    alignJustify: 'Justify',
    link: 'Link',
    linkUrl: 'Link URL',
    applyLink: 'Apply',
    removeLink: 'Remove link',
    cancel: 'Cancel',
    divider: 'Horizontal line',
    clear: 'Clear formatting',
    undo: 'Undo',
    redo: 'Redo',
  },
  signaturePad: {
    signature: 'Signature',
    placeholder: 'Sign here',
    undo: 'Undo the last stroke',
    clear: 'Clear the signature',
  },
  rating: {
    star: '{0} star',
    stars: '{0} stars',
  },
  carousel: {
    carousel: 'Carousel',
    slide: 'slide',
    slideLabel: '{0} of {1}',
    goToSlide: 'Go to slide {0}',
    previousSlide: 'Previous slide',
    nextSlide: 'Next slide',
    play: 'Start automatic slide show',
    pause: 'Pause automatic slide show',
    pagination: 'Select a slide',
  },
  slider: {
    minimum: 'Minimum',
    maximum: 'Maximum',
  },
  fileUpload: {
    drop: 'Drop files here or choose them from your device.',
    choose: 'Choose files',
    upload: 'Upload',
    cancel: 'Cancel',
    noFile: 'No file chosen',
    progress: 'Upload progress',
    pending: 'Pending files',
    completed: 'Uploaded files',
    uploaded: 'Upload complete',
    failed: 'Upload failed',
    queuedOne: '1 file ready to upload',
    queued: '{0} files ready to upload',
    invalidTypeSummary: '{0}: invalid file type,',
    invalidTypeDetail: 'allowed file types: {0}.',
    invalidSizeSummary: '{0}: invalid file size,',
    invalidSizeDetail: 'maximum upload size is {0}.',
    invalidLimitSummary: 'Maximum number of files exceeded,',
    invalidLimitDetail: 'the limit is {0}.',
  },
  pickList: {
    moveAllToTarget: 'Move all to the target list',
    moveAllToSource: 'Move all to the source list',
    moveToTarget: 'Move to the target list',
    moveToSource: 'Move to the source list',
    moveTop: 'Move to the top',
    moveUp: 'Move up',
    moveDown: 'Move down',
    moveBottom: 'Move to the bottom',
    source: 'Source',
    target: 'Target',
    filter: 'Search',
    empty: 'No items',
    emptyFilter: 'No results',
    moved: '{0} items moved.',
    reordered: 'Order updated.',
  },
  paginator: {
    label: 'Pagination',
    first: 'First page',
    last: 'Last page',
    page: 'Page {0}',
    range: '{0}–{1} of {2}',
    rowsPerPage: 'Rows per page',
    previous: 'Previous',
    next: 'Next',
    firstShort: 'First',
    lastShort: 'Last',
    previousPage: 'Previous page',
    nextPage: 'Next page',
  },
  table: {
    empty: 'No results.',
    loading: 'Loading…',
    sortBy: 'Sort by {0}',
    selectAll: 'Select all rows',
    selectRow: 'Select {0}',
    actions: 'Actions',
    search: 'Search',
    filterBy: 'Filter {0}',
    clearFilter: 'Clear',
    applyFilter: 'Apply',
    all: 'All',
    condition: 'Condition',
    details: 'Details of {0}',
    detailsColumn: 'Details',
    editRow: 'Edit {0}',
    saveRow: 'Save {0}',
    cancelEdit: 'Cancel editing {0}',
    groupCount: '{0} rows',
    resizeColumn: 'Resize {0}',
    moveRow: 'Move {0}',
    moved: '{0}: position {1} of {2}',
    moveHint: 'Use the up and down arrow keys to move the row.',
    matchContains: 'Contains',
    matchNotContains: 'Does not contain',
    matchStartsWith: 'Starts with',
    matchEndsWith: 'Ends with',
    matchEquals: 'Equals',
    matchNotEquals: 'Does not equal',
    matchLt: 'Less than',
    matchLte: 'Less than or equal to',
    matchGt: 'Greater than',
    matchGte: 'Greater than or equal to',
  },
  gallery: {
    gallery: 'Gallery',
    imageOf: 'Image {0} of {1}',
    previous: 'Previous image',
    next: 'Next image',
    thumbnails: 'Thumbnails',
    fullScreen: 'View full screen',
    close: 'Close',
    play: 'Play',
    pause: 'Pause',
  },
  compare: {
    position: 'Comparison position',
    before: 'Before',
    after: 'After',
  },
  terminal: {
    terminal: 'Terminal',
    command: 'Command',
    notFound: 'Command not found: {0}',
  },
  chat: {
    messages: 'Messages',
    message: 'Message',
    send: 'Send',
    you: 'You',
    typing: '{0} is typing…',
    attach: 'Attach file',
  },
  ai: {
    pending: 'Pending',
    inProgress: 'In progress',
    completed: 'Completed',
    failed: 'Failed',
    thinking: 'Thinking…',
    thought: 'Reasoning',
    thoughtFor: 'Thought for {0}',
    seconds: '{0}s',
    running: 'Running {0}',
    ran: 'Ran {0}',
    runFailed: 'Failed to run {0}',
    runDenied: 'Denied {0}',
    awaitingApproval: 'Waiting for approval to run {0}',
    input: 'Input',
    output: 'Output',
    error: 'Error',
    approve: 'Approve',
    deny: 'Deny',
    approved: 'Approved',
    denied: 'Denied',
    usedSource: 'Used 1 source',
    usedSources: 'Used {0} sources',
    opensInNewTab: '(opens in a new tab)',
    previousSource: 'Previous source',
    nextSource: 'Next source',
    sourceOf: '{0} of {1}',
    citation: 'Citation: {0}',
    moreSources: '+{0}',
    suggestions: 'Suggestions',
    stepsDone: '{0} of {1} done',
    toDo: 'To do: {0}',
    doneCount: 'Completed: {0}',
    restore: 'Restore',
    checkpoint: 'Checkpoint',
    context: 'Context',
    contextUsed: '{0}% context',
    contextUsage: 'Context used',
    tokensOf: '{0} of {1} tokens',
    inputTokens: 'Input',
    outputTokens: 'Output',
    reasoningTokens: 'Reasoning',
    cachedTokens: 'Cached',
    cost: 'Cost',
    stackFailed: 'Failed: {0}',
    internalFrames: 'Internal frames: {0}',
    copyError: 'Copy the error',
    ranTests: 'Tests run: {0}',
    testsFailed: 'failed: {0}',
    testsSkipped: 'skipped: {0}',
    testCount: 'Tests: {0}',
    passed: 'Passed',
    skipped: 'Skipped',
    promptPlaceholder: 'Send a message…',
    send: 'Send',
    stop: 'Stop',
    attach: 'Attach files',
    removeAttachment: 'Remove {0}',
    attachments: 'Attachments',
    scrollToBottom: 'Scroll to the latest message',
    copy: 'Copy',
    copied: 'Copied',
    retry: 'Regenerate',
    edit: 'Edit',
    goodResponse: 'Good response',
    badResponse: 'Bad response',
    assistant: 'Assistant',
    result: 'Result',
    model: 'Model',
    tools: 'Tools',
  },
  imageEditor: {
    editor: 'Image editor',
    rotateLeft: 'Rotate left',
    rotateRight: 'Rotate right',
    flipHorizontal: 'Flip horizontally',
    flipVertical: 'Flip vertically',
    crop: 'Crop',
    applyCrop: 'Apply crop',
    cancelCrop: 'Cancel crop',
    brightness: 'Brightness',
    contrast: 'Contrast',
    saturation: 'Saturation',
    grayscale: 'Grayscale',
    zoom: 'Zoom',
    reset: 'Reset',
    undo: 'Undo',
    redo: 'Redo',
    download: 'Download',
    cropArea: 'Crop area',
  },
  pdfViewer: {
    toolbar: 'Document controls',
    thumbnails: 'Thumbnails',
    page: 'Page {0}',
    pageNumber: 'Page number',
    ofPages: 'of {0}',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    rotateLeft: 'Rotate left',
    rotateRight: 'Rotate right',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoom: 'Zoom',
    fitWidth: 'Fit width',
    fitPage: 'Fit page',
    loading: 'Loading document…',
    loadError: 'The document could not be loaded.',
    pages: 'Pages',
  },
  chart: {
    chart: 'chart',
    data: 'Data of {0}',
    toggle: 'Show or hide {0}',
    total: 'Total',
    change: 'Change',
    range: 'Range',
    size: 'Size',
    share: 'Share',
    value: 'Value',
    group: 'Group',
    open: 'Open',
    high: 'High',
    low: 'Low',
    close: 'Close',
    hint: 'Use the arrow keys to move through the data.',
  },
  chart3d: {
    hint: 'Use the arrow keys to move through the data, Shift + arrows to turn the chart, + and - to zoom in or out, and 0 to go back to the starting view.',
    unsupported: 'This browser cannot draw 3D charts. The data is available as a table for screen readers.',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Back to the starting view',
  },
  functionPlot: {
    hint: 'Use the left and right arrows to move the cursor along x, Shift + arrows to move the plot, + and - to zoom in or out, and 0 to go back to the starting view.',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Back to the starting view',
  },
  math: {
    empty: 'Write an expression.',
    unexpected: 'Unexpected "{0}" at position {1}.',
    end: 'The expression ends too soon.',
    unknown: 'There is no name "{0}" (position {1}).',
    arguments: 'Wrong number of arguments for {0}, or its parentheses are missing.',
    notFunction: '"{0}" is not a function (position {1}).',
  },
  diagram: {
    diagram: 'diagram',
    node: 'node',
    connection: 'connection',
    hint: 'Use the wheel to zoom, Shift + wheel to pan, the arrow keys to move through the nodes and connections, Shift + arrows to move a node, Ctrl + Shift + arrows to resize it, C to connect it to another, F2 or a double click to rename, Delete to remove, Ctrl + Z to undo and Ctrl + Y to redo.',
    readonlyHint: 'Use the arrow keys to move through the nodes and connections, and Enter to open one.',
    controls: 'Diagram controls',
    select: 'Select',
    pan: 'Move the view',
    connect: 'Connect',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoom: 'Zoom: {0}. Back to 100 %',
    fit: 'Fit to view',
    duplicate: 'Duplicate',
    delete: 'Delete',
    undo: 'Undo',
    redo: 'Redo',
    edge: '{0} to {1}',
    outgoing: 'To {0}',
    incoming: 'From {0}',
    data: 'Connections of {0}',
    source: 'Source',
    target: 'Target',
    label: 'Label',
    moved: '{0} moved to {1}, {2}',
    connecting: 'Connecting {0}. Choose the target with the arrow keys and press Enter, or Escape to cancel.',
    connected: '{0} connected to {1}',
    refused: '{0} cannot be connected to {1}',
    cancelled: 'Connection cancelled',
    deleted: 'Items deleted: {0}',
    duplicated: 'Items duplicated: {0}',
    undone: 'Change undone',
    redone: 'Change redone',
    arranged: 'Diagram arranged',
    inLane: 'Lane {0}',
    rename: 'Rename',
    name: 'Name',
    renamed: 'Renamed to {0}',
    updated: 'Connection updated',
    type: 'Type',
    line: 'Line',
    curve: 'Curve',
    steps: 'Steps',
    straight: 'Straight',
    pattern: 'Pattern',
    solid: 'Solid',
    dashed: 'Dashed',
    animated: 'Animated',
    edgeToolbar: 'Selected connections',
    direction: 'Direction',
    forward: 'Arrow to the target',
    backward: 'Arrow to the source',
    both: 'Arrows both ways',
    none: 'No arrows',
    resetShape: 'Reset the shape',
    cardinality: 'Cardinality',
    oneToOne: 'One to one',
    oneToMany: 'One to many',
    oneToZeroOrMany: 'One to zero or many',
    manyToMany: 'Many to many',
    resized: '{0} resized to {1} × {2}',
  },
  spreadsheet: {
    grid: 'Spreadsheet',
    description: 'Spreadsheet. Arrow keys move, Enter or F2 edits, type to replace a cell.',
    toolbar: 'Spreadsheet tools',
    nameBox: 'Cell address',
    formula: 'Formula',
    functions: 'Functions',
    undo: 'Undo',
    redo: 'Redo',
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strike: 'Strikethrough',
    textColor: 'Text color',
    fillColor: 'Fill color',
    resetColor: 'Reset',
    alignLeft: 'Align left',
    alignCenter: 'Center',
    alignRight: 'Align right',
    wrap: 'Wrap text',
    merge: 'Merge cells',
    unmerge: 'Unmerge cells',
    borders: 'Borders',
    bordersAll: 'All borders',
    bordersOuter: 'Outer borders',
    bordersBottom: 'Bottom border',
    bordersNone: 'No borders',
    numberFormat: 'Number format',
    formatGeneral: 'General',
    formatNumber: 'Number',
    formatCurrency: 'Currency',
    formatPercent: 'Percent',
    formatDate: 'Date',
    formatDateTime: 'Date and time',
    formatText: 'Plain text',
    decreaseDecimals: 'Fewer decimals',
    increaseDecimals: 'More decimals',
    freeze: 'Freeze',
    freezeNone: 'Unfreeze',
    freezeRows: 'Freeze up to row {0}',
    freezeColumns: 'Freeze up to column {0}',
    freezeFirstRow: 'Freeze first row',
    filter: 'Filter',
    addFilter: 'Create a filter',
    removeFilter: 'Remove filter',
    filterColumn: 'Filter column {0}',
    sortAscending: 'Sort A to Z',
    sortDescending: 'Sort Z to A',
    search: 'Search',
    selectAllValues: 'Select all',
    emptyValue: '(Blanks)',
    apply: 'Apply',
    clearFilter: 'Clear filter',
    cut: 'Cut',
    copy: 'Copy',
    paste: 'Paste',
    pasteValues: 'Paste values only',
    insertRowAbove: 'Insert row above',
    insertRowBelow: 'Insert row below',
    insertColumnLeft: 'Insert column left',
    insertColumnRight: 'Insert column right',
    deleteRows: 'Delete {0} row(s)',
    deleteColumns: 'Delete {0} column(s)',
    clearContents: 'Clear contents',
    cellMenu: 'Cell options',
    sheets: 'Sheets',
    addSheet: 'Add sheet',
    sheetName: 'Sheet{0}',
    sheetOptions: 'Options for {0}',
    renameSheet: 'Rename',
    duplicateSheet: 'Duplicate',
    deleteSheet: 'Delete',
    deleteSheetNamed: 'Delete {0}',
    sheetDeleted: '{0} deleted. Ctrl+Z brings it back.',
    newWorkbook: 'New spreadsheet',
    newWorkbookDone: 'New spreadsheet. Ctrl+Z brings the previous one back.',
    moveLeft: 'Move left',
    moveRight: 'Move right',
    copyOf: '{0} copy',
    sheetNameTaken: 'Another sheet already has this name.',
    file: 'File',
    exportCsv: 'Download as CSV',
    exportXlsx: 'Download as XLSX',
    importFile: 'Import CSV or XLSX',
    importFailed: 'The file could not be read.',
    sum: 'Sum',
    average: 'Average',
    count: 'Count',
    summary: 'Selection summary',
    resizeColumn: 'Resize column {0}',
    resizeRow: 'Resize row {0}',
    fillHandle: 'Fill handle: drag to extend the selection',
    readonlyCell: 'This cell is read-only.',
    invalidList: 'Pick one of: {0}.',
    invalidNumber: 'Enter a number.',
    invalidInteger: 'Enter a whole number.',
    invalidDate: 'Enter a date.',
    invalidRange: 'Enter a value from {0} to {1}.',
    copied: 'Copied {0}.',
    cutDone: 'Cut {0}.',
    pasted: 'Pasted into {0}.',
    filled: 'Filled {0}.',
    sorted: 'Sorted.',
    filtered: 'Filter applied: {0} rows shown.',
    undone: 'Undone.',
    redone: 'Redone.',
    selected: 'Selected {0}.',
    formulaOf: 'Formula {0}',
    clipboardBlocked: 'The browser blocked the clipboard. Use Ctrl+V to paste.',
    imported: 'Imported {0}.',
    dataValidation: 'Allowed values',
  },
  validation: {
    required: 'This field is required.',
    minLength: 'Must be at least {0} characters.',
    maxLength: 'Must be at most {0} characters.',
    min: 'The minimum value is {0}.',
    max: 'The maximum value is {0}.',
    email: 'The email is not valid.',
    pattern: 'The format is not valid.',
    incomplete: 'The value is incomplete.',
    passwordRequirements: 'The password does not meet the requirements.',
    invalid: 'The value is not valid.',
  },
};

/** Replaces `{0}`, `{1}`… with the arguments. */
export function cyrFormat(template: string, ...args: readonly (string | number)[]): string {
  return template.replace(/\{(\d+)\}/g, (match, index: string) => {
    const value = args[Number(index)];
    return value === undefined ? match : String(value);
  });
}

function mergeTexts(base: CyrTexts, override: CyrTextsOverride): CyrTexts {
  const merged = { ...base } as Record<keyof CyrTexts, object>;
  for (const group of Object.keys(override) as (keyof CyrTexts)[]) {
    merged[group] = { ...base[group], ...override[group] };
  }
  return merged as CyrTexts;
}

/**
 * Language of the components. Spanish by default, with the browser locale for dates and numbers.
 * To change it at runtime: `inject(CyrI18n).use(CYR_TEXTS_EN, 'en')`.
 */
@Injectable({ providedIn: 'root' })
export class CyrI18n {
  private readonly state = signal<{ texts: CyrTexts; locale: string | undefined }>({
    texts: CYR_TEXTS_ES,
    locale: undefined,
  });

  readonly texts = computed(() => this.state().texts);
  /** BCP 47 locale for `Intl` (dates and numbers). `undefined` uses the browser's. */
  readonly locale = computed(() => this.state().locale);

  /** Applies `texts` over the Spanish texts: passing only what changes is enough. */
  use(texts: CyrTextsOverride, locale?: string): void {
    this.state.set({ texts: mergeTexts(CYR_TEXTS_ES, texts), locale });
  }
}

export interface CyrvaneUiOptions extends CyrConfigOptions {
  texts?: CyrTextsOverride;
  locale?: string;
}

/**
 * Global options in the application providers:
 * `provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en', ripple: true, scrollToInvalid: true })`.
 */
export function provideCyrvaneUi(options: CyrvaneUiOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      inject(CyrI18n).use(options.texts ?? {}, options.locale);
      inject(CyrConfig).configure(options);
      inject(CyrRipple).connect();
      inject(CyrInvalidScroller).connect();
    }),
  ]);
}
