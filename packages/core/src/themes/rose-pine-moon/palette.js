import rosePine from '../rose-pine/palette.js'

export default {
    // Dawn
    light: rosePine.light,

    // Moon
    dark: {
        recessed: '#232136',
        base: '#232136',
        surface: '#2a273f',
        overlay: '#6e6a86',
        text: '#e0def4',
        bright: '#e0def4',

        primary: '#9ccfd8',
        primaryLight: '#3e8fb0',
        accent: '#c4a7e7',

        alert: {
            note: '#3e8fb0',
            tip: '#9ccfd8',
            important: '#c4a7e7',
            warning: '#f6c177',
            caution: '#eb6f92',
        },

        // Surface barely differs from base: table borders take highlight-med to show,
        // and a hovered tab lifts to surface, as its header is base.
        overrides: {
            'table-border': '#44415a',
            'tabs-btn-hover-bg': '#2a273f',
        },
    },
}
