import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';

export default {
    output: [
        { file: "./dist/index.cjs.js", format: "cjs"}
    ],
    external: [
        // Runtime dependencies are required from node_modules rather than
        // bundled (eventsource pulls in Node's http/https internals).
        'eventsource',
        'inf-ee',
        'jwt-decode'
    ],
    onwarn: (warning) => {
        const skip_codes = [
            'THIS_IS_UNDEFINED',
            'MISSING_GLOBAL_NAME'
        ];
        if (skip_codes.indexOf(warning.code) != -1) return;
        console.error(warning);
    },
    plugins: [
        resolve(),
        commonjs()
    ]
};