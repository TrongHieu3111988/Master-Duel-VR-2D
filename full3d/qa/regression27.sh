mkdir -p $OUT
: >$Q/tests.log
test_one(){
 local key=$1
 shift
 "$@" >"$OUT/$key.log" 2>&1
 echo "$key $?" >>$Q/tests.log
}
test_one legacy npm test
test_one preflight node qa/preflight22.mjs
test_one verify-core node qa/verify-core.mjs 100
test_one families node qa/families.mjs 12
for name in interactions negation session hologram selections23 projection23 pacing23 factory23.test;do test_one $name node qa/$name.mjs;done
for name in cross seats handoff multi order contacts;do test_one $name node qa/checks/$name.mjs;done
test_one surface node qa/surface25.mjs
cat $Q/tests.log
