# ChemEdit Lister plugin for Total Commander.
#   cmake -S tclister -B build64 -A x64   -DWEBVIEW2_DIR=<extracted Microsoft.Web.WebView2 NuGet package>
#   cmake -S tclister -B build32 -A Win32 -DWEBVIEW2_DIR=...
#   cmake --build build64 --config Release   → chemedit.wlx64 (32-bit build → chemedit.wlx)
cmake_minimum_required(VERSION 3.20)
project(chemedit_wlx CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")  # static CRT: no VC++ redistributable needed

set(WEBVIEW2_DIR "" CACHE PATH "Extracted Microsoft.Web.WebView2 NuGet package")
if(NOT EXISTS "${WEBVIEW2_DIR}/build/native/include/WebView2.h")
  message(FATAL_ERROR "Set WEBVIEW2_DIR to the extracted Microsoft.Web.WebView2 NuGet package")
endif()

if(CMAKE_SIZEOF_VOID_P EQUAL 8)
  set(WV2_ARCH x64)
  set(WLX_SUFFIX .wlx64)
else()
  set(WV2_ARCH x86)
  set(WLX_SUFFIX .wlx)
endif()

# bridge.js → a C++ wide string literal (file(READ/WRITE) copies it verbatim, no ${} substitution)
file(READ "${CMAKE_CURRENT_SOURCE_DIR}/src/bridge.js" BRIDGE_JS)
file(WRITE "${CMAKE_CURRENT_BINARY_DIR}/gen/bridge_js.h"
  "// generated from src/bridge.js\n#pragma once\nstatic const wchar_t kBridgeJs[] = LR\"CEJS(${BRIDGE_JS})CEJS\";\n")
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS "${CMAKE_CURRENT_SOURCE_DIR}/src/bridge.js")

add_library(chemedit SHARED src/chemedit_wlx.cpp chemedit.def)
target_include_directories(chemedit PRIVATE
  "${WEBVIEW2_DIR}/build/native/include"
  "${CMAKE_CURRENT_BINARY_DIR}/gen")
target_compile_definitions(chemedit PRIVATE UNICODE _UNICODE WIN32_LEAN_AND_MEAN NOMINMAX)
target_compile_options(chemedit PRIVATE /W3 /utf-8 /EHsc)
target_link_libraries(chemedit PRIVATE
  "${WEBVIEW2_DIR}/build/native/${WV2_ARCH}/WebView2LoaderStatic.lib"
  user32 gdi32 shell32 ole32 oleaut32 advapi32 uuid version)
set_target_properties(chemedit PROPERTIES PREFIX "" OUTPUT_NAME chemedit SUFFIX "${WLX_SUFFIX}")
