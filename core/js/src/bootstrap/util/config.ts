/**
 * --------------------------------------------------------------------------
 * Bootstrap util/config.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import Manipulator from '../dom/manipulator.js'
import { isElement, toType } from './index.js'
import type { ComponentConfig, ComponentConfigType, ConfigStatic } from '../types'

class Config {
  static get Default(): ComponentConfig {
    return {}
  }

  static get DefaultType(): ComponentConfigType {
    return {}
  }

  static get NAME(): string {
    throw new Error('You have to implement the static method "NAME", for each component!')
  }

  _getConfig(config?: ComponentConfig): ComponentConfig {
    config = this._mergeConfigObj(config)
    config = this._configAfterMerge(config)
    this._typeCheckConfig(config)
    return config
  }

  _configAfterMerge(config: ComponentConfig): ComponentConfig {
    return config
  }

  _mergeConfigObj(config?: ComponentConfig, element?: HTMLElement): ComponentConfig {
    const jsonConfig = isElement(element) ? Manipulator.getDataAttribute(element, 'config') : {}
    const ctor = this.constructor as unknown as ConfigStatic

    return {
      ...ctor.Default,
      ...(typeof jsonConfig === 'object' ? jsonConfig : {}),
      ...(isElement(element) ? this._readDataAttributes(element) : {}),
      ...(typeof config === 'object' ? config : {}),
    }
  }

  // An attribute is always text, and `getDataAttributes()` guesses a type from it.
  // When the guess is wrong for an option of one plain type, read the text the way
  // the option means it: `caption="2024"` is a string, a bare `loop` is `true`.
  _readDataAttributes(element: HTMLElement): ComponentConfig {
    const { DefaultType } = this.constructor as unknown as ConfigStatic
    const attributes: ComponentConfig = Manipulator.getDataAttributes(element)

    for (const [property, expectedTypes] of Object.entries(DefaultType)) {
      if (!(property in attributes) || new RegExp(expectedTypes).test(toType(attributes[property]))) {
        continue
      }

      const text = Manipulator.getAttribute(element, property)
      if (expectedTypes === 'string') {
        attributes[property] = text
      } else if (text === '' && expectedTypes === 'boolean') {
        attributes[property] = true
      }
    }

    return attributes
  }

  _typeCheckConfig(config: ComponentConfig, configTypes?: ComponentConfigType): void {
    const ctor = this.constructor as unknown as ConfigStatic
    const types = configTypes || ctor.DefaultType

    for (const [property, expectedTypes] of Object.entries(types)) {
      const value = config[property]
      const valueType = isElement(value) ? 'element' : toType(value)

      if (!new RegExp(expectedTypes).test(valueType)) {
        throw new TypeError(`${ctor.NAME.toUpperCase()}: Option "${property}" provided type "${valueType}" but expected type "${expectedTypes}".`)
      }
    }
  }
}

export default Config
