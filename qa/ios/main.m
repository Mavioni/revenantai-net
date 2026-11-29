#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
@interface MotionApp : UIResponder <UIApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler>
@property(strong, nonatomic) UIWindow *window;
@property(strong, nonatomic) WKWebView *web;
@end
@implementation MotionApp
-(void)record:(NSString *)data {
 NSURL *dir=[[[NSFileManager defaultManager] URLsForDirectory:NSDocumentDirectory inDomains:NSUserDomainMask] firstObject];
 [data writeToURL:[dir URLByAppendingPathComponent:@"result.json"] atomically:YES encoding:NSUTF8StringEncoding error:nil];
}
-(BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options {
 self.window=[[UIWindow alloc] initWithFrame:UIScreen.mainScreen.bounds];
 WKWebViewConfiguration *config=[WKWebViewConfiguration new];
 [config.userContentController addScriptMessageHandler:self name:@"result"];
 self.web=[[WKWebView alloc] initWithFrame:self.window.bounds configuration:config];
 self.web.navigationDelegate=self;
 UIViewController *controller=[UIViewController new];
 controller.view=self.web;
 self.window.rootViewController=controller;
 [self.window makeKeyAndVisible];
 NSURL *page=[[NSBundle mainBundle] URLForResource:@"index" withExtension:@"html" subdirectory:@"site"];
 [self.web loadFileURL:page allowingReadAccessToURL:[page URLByDeletingLastPathComponent]];
 return YES;
}
-(void)webView:(WKWebView *)web didFinishNavigation:(WKNavigation *)navigation {
 NSString *source=[NSString stringWithContentsOfURL:[[NSBundle mainBundle] URLForResource:@"test" withExtension:@"js"] encoding:NSUTF8StringEncoding error:nil];
 [web evaluateJavaScript:source completionHandler:^(id result,NSError *error){
   if(error) [self record:[NSString stringWithFormat:@"{\"ok\":false,\"error\":\"Native evaluation failed %ld\"}",(long)error.code]];
 }];
}
-(void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
 [self record:(NSString *)message.body];
}
@end
int main(int argc,char *argv[]) {
 @autoreleasepool { return UIApplicationMain(argc,argv,nil,NSStringFromClass([MotionApp class])); }
}
