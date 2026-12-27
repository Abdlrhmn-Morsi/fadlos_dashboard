import AppKit
// Run from the repository root: swift scripts/generate-pwa-assets.swift "$PWD"
let root = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : FileManager.default.currentDirectoryPath
for directory in ["icons", "splash"] { try! FileManager.default.createDirectory(atPath: root + "/public/" + directory, withIntermediateDirectories: true) }
let source = NSImage(contentsOfFile: root + "/src/assets/app_logo_primary.png")!
let mark = NSImage(size: source.size)
mark.lockFocus()
source.draw(in: NSRect(origin: .zero, size: source.size))
NSColor(srgbRed: 243/255, green: 201/255, blue: 77/255, alpha: 1).setFill()
NSRect(origin: .zero, size: source.size).fill(using: .sourceIn)
mark.unlockFocus()
for (side, name) in [(192,"icon-192.png"),(512,"icon-512.png"),(180,"apple-touch-icon.png")] {
 let image = NSImage(size: NSSize(width: side, height: side))
 image.lockFocus()
 NSColor(srgbRed: 49/255, green: 85/255, blue: 217/255, alpha: 1).setFill(); NSRect(x:0,y:0,width:side,height:side).fill()
 let width = CGFloat(side) * 0.62
 let height = width * source.size.height / source.size.width
 mark.draw(in:NSRect(x:(CGFloat(side)-width)/2,y:(CGFloat(side)-height)/2,width:width,height:height))
 image.unlockFocus()
 let rep = NSBitmapImageRep(data:image.tiffRepresentation!)!
 let scaled = NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:side,pixelsHigh:side,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
 NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current=NSGraphicsContext(bitmapImageRep:scaled)
 NSImage(size:image.size,flipped:false,drawingHandler:{rect in rep.draw(in:rect);return true}).draw(in:NSRect(x:0,y:0,width:side,height:side))
 NSGraphicsContext.restoreGraphicsState()
 try! scaled.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:root+"/public/icons/"+name))
}

let icon=NSImage(contentsOfFile:root+"/public/icons/icon-512.png")!
let blue=NSColor(srgbRed:49/255,green:85/255,blue:217/255,alpha:1)
let sizes=[(320,568,2),(375,667,2),(414,736,3),(375,812,3),(390,844,3),(393,852,3),(402,874,3),(414,896,2),(414,896,3),(420,912,3),(428,926,3),(430,932,3),(440,956,3),(744,1133,2),(768,1024,2),(810,1080,2),(820,1180,2),(834,1112,2),(834,1194,2),(834,1210,2),(1024,1366,2),(1032,1376,2)]
var links=[String]()
for (logicalWidth,logicalHeight,scale) in sizes {
 for landscape in [false,true] {
  let w=(landscape ? logicalHeight:logicalWidth)*scale,h=(landscape ? logicalWidth:logicalHeight)*scale
  let image=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:w,pixelsHigh:h,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
  NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current=NSGraphicsContext(bitmapImageRep:image)
  blue.setFill();NSRect(x:0,y:0,width:w,height:h).fill()
  let side=CGFloat(128*scale)
  icon.draw(in:NSRect(x:(CGFloat(w)-side)/2,y:(CGFloat(h)-side)/2+CGFloat(20*scale),width:side,height:side))
  let title=NSAttributedString(string:"Fadlos Dashboard",attributes:[.font:NSFont.systemFont(ofSize:CGFloat(18*scale),weight:.semibold),.foregroundColor:NSColor.white])
  let titleSize=title.size();title.draw(at:NSPoint(x:(CGFloat(w)-titleSize.width)/2,y:CGFloat(h)/2-CGFloat(86*scale)))
  NSGraphicsContext.restoreGraphicsState()
  let name="\(w)x\(h).png"
  try! image.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:root+"/public/splash/"+name))
  let orientation=landscape ? "landscape":"portrait"
  links.append("  <link rel=\"apple-touch-startup-image\" href=\"/splash/\(name)\" media=\"(device-width: \(logicalWidth)px) and (device-height: \(logicalHeight)px) and (-webkit-device-pixel-ratio: \(scale)) and (orientation: \(orientation))\" />")
 }
}
// Existing media-qualified links have stable dimensions. Print them when adding devices.
print(links.joined(separator: "\n"))
