import { mount } from 'svelte'
import '@tabler/core/dist/css/tabler.css'
import '@tabler/core/dist/css/tabler-themes.css'
import Root from './Root.svelte'

mount(Root, { target: document.getElementById('app')! })
