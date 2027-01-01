import { layoutDevices, type DeviceLayout, type ElementOptions, type LayoutDevice } from './model'

export function sharesDeviceLayout({ responsive }: ElementOptions) {
  return responsive?.linked ?? !layoutDevices.some((device) =>
    Object.values(responsive?.[device] ?? {}).some((value) => value !== undefined))
}

export function baseDeviceLayout(options: ElementOptions): DeviceLayout {
  return {
    width: options.width, height: options.height, padding: options.padding, margin: options.margin, textSize: options.fontSize,
    horizontal: options.layout?.horizontal, vertical: options.layout?.vertical, widthMode: options.layout?.widthMode,
    maxWidth: options.layout?.maxWidth, minHeight: options.layout?.minHeight, gap: options.layout?.gap ?? options.gap,
    order: options.layout?.order, columns: options.layout?.columns,
    lineHeight: options.lineHeight, letterSpacing: options.letterSpacing, weight: options.weight, textCase: options.textCase, align: options.align,
  }
}

export function activeDeviceLayout(options: ElementOptions, device: LayoutDevice): DeviceLayout | undefined {
  return sharesDeviceLayout(options) ? undefined : options.responsive?.[device]
}

export function sharedLayoutPatch(options: ElementOptions, values: DeviceLayout): Partial<ElementOptions> {
  return {
    width: values.width, height: values.height, padding: values.padding, margin: values.margin, fontSize: values.textSize,
    gap: values.gap,
    ...Object.fromEntries((['lineHeight','letterSpacing','weight','textCase','align'] as const)
      .filter((key) => Object.hasOwn(values, key)).map((key) => [key, values[key]])),
    layout: {
      ...options.layout, maxWidth: values.maxWidth, minHeight: values.minHeight, gap: values.gap,
      horizontal: values.horizontal, vertical: values.vertical, widthMode: values.widthMode,
      order: values.order, columns: values.columns,
    },
  }
}
