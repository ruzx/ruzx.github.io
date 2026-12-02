// Total Commander Lister plugin interface (subset used by ChemEdit), after Christian Ghisler's listplug.h.
#pragma once
#include <windows.h>

#define lc_copy        1
#define lc_newparams   2
#define lc_selectall   3
#define lc_setpercent  4

#define lcp_wraptext     1
#define lcp_fittowindow  2
#define lcp_ansi         4
#define lcp_ascii        8
#define lcp_variable     12
#define lcp_forceshow    16
#define lcp_fitlargeronly 32
#define lcp_center       64
#define lcp_darkmode     128
#define lcp_darkmodenative 256

#define LISTPLUGIN_OK    0
#define LISTPLUGIN_ERROR 1

extern "C" {
HWND __stdcall ListLoad(HWND ParentWin, char* FileToLoad, int ShowFlags);
HWND __stdcall ListLoadW(HWND ParentWin, WCHAR* FileToLoad, int ShowFlags);
int __stdcall ListLoadNext(HWND ParentWin, HWND PluginWin, char* FileToLoad, int ShowFlags);
int __stdcall ListLoadNextW(HWND ParentWin, HWND PluginWin, WCHAR* FileToLoad, int ShowFlags);
void __stdcall ListCloseWindow(HWND ListWin);
void __stdcall ListGetDetectString(char* DetectString, int maxlen);
int __stdcall ListSendCommand(HWND ListWin, int Command, int Parameter);
}
