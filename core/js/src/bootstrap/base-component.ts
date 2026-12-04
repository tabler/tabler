/**
 * --------------------------------------------------------------------------
 * Bootstrap base-component.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import Data from './dom/data.js'
import EventHandler from './dom/event-handler.js'
import Config from './util/config'
import { executeAfterTransition, getElement } from './util/index.js'
import type { BaseComponentStatic, ComponentConfig, ElementSelector } from './types'

const VERSION = '5.3.8'

interface ComponentClass<T> {
  new (element: ElementSelector, config?: ComponentConfig): T
  getInstance(element: ElementSelector): T | null
}

class BaseComponent extends Config {
  _element!: HTMLElement
  _config!: ComponentConfig

  constructor(element: ElementSelector, config?: ComponentConfig) {
    super()

    const resolved = getElement(element)
    if (!resolved) {
      return
    }

    const ctor = this.constructor as unknown as BaseComponentStatic
    Data.get<BaseComponent>(resolved, ctor.DATA_KEY)?.dispose()

    this._element = resolved
    this._config = this._getConfig(config)

    Data.set(this._element, ctor.DATA_KEY, this)
  }

  dispose(): void {
    const ctor = this.constructor as unknown as BaseComponentStatic
    Data.remove(this._element, ctor.DATA_KEY)
    EventHandler.off(this._element, ctor.EVENT_KEY)

    for (const propertyName of Object.getOwnPropertyNames(this)) {
      ;(this as Record<string, unknown>)[propertyName] = null
    }
  }

  _queueCallback(callback: () => void | Promise<void>, element: HTMLElement, isAnimated = true): Promise<void> {
    let settle!: (result?: void | Promise<void>) => void
    const promise = new Promise<void>((resolve) => {
      settle = resolve
    })

    executeAfterTransition(
      () => {
        try {
          settle(this._element ? callback() : undefined)
        } finally {
          settle()
        }
      },
      element,
      isAnimated,
    )

    return promise
  }

  _getConfig(config?: ComponentConfig): ComponentConfig {
    config = this._mergeConfigObj(config, this._element)
    config = this._configAfterMerge(config)
    this._typeCheckConfig(config)
    return config
  }

  static getInstance<T extends BaseComponent>(this: { prototype: T }, element: ElementSelector): T | null {
    return Data.get<T>(getElement(element)!, (this as unknown as BaseComponentStatic).DATA_KEY)
  }

  static getOrCreateInstance<T extends BaseComponent>(this: { prototype: T }, element: ElementSelector, config: ComponentConfig = {}): T {
    return (this as unknown as ComponentClass<T>).getInstance(element) || new (this as unknown as ComponentClass<T>)(element, typeof config === 'object' ? config : undefined)
  }

  static get VERSION(): string {
    return VERSION
  }

  static get DATA_KEY(): string {
    return `bs.${this.NAME}`
  }

  static get EVENT_KEY(): string {
    return `.${this.DATA_KEY}`
  }

  static eventName(name: string): string {
    return `${name}${this.EVENT_KEY}`
  }
}

export default BaseComponent
