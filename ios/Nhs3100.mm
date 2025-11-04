#import "Nhs3100.h"

@implementation Nhs3100
- (NSNumber *)multiply:(double)a b:(double)b {
    NSNumber *result = @(a * b);

    return result;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
    return std::make_shared<facebook::react::NativeNhs3100SpecJSI>(params);
}

+ (NSString *)moduleName
{
  return @"Nhs3100";
}

@end
