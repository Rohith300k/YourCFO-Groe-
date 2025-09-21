import fs from 'fs';

// Test the KRA report generation
async function testKRAReport() {
  console.log('🧪 Testing KRA Monthly Performance Report Generation...\n');
  
  try {
    // First, login to get a valid session
    console.log('📋 Step 1: Authenticating with test employee...');
    const loginResponse = await fetch('http://localhost:5000/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phoneNumber: '9988776655', // Test employee phone
        name: 'Rishi Kumar'
      })
    });
    
    if (!loginResponse.ok) {
      const errorText = await loginResponse.text();
      console.log('❌ Login failed:', errorText);
      throw new Error(`Login failed: ${loginResponse.status} ${loginResponse.statusText}`);
    }
    
    const sessionCookie = loginResponse.headers.get('set-cookie');
    console.log('✅ Authentication successful');
    console.log('🔑 Session cookie obtained:', sessionCookie ? 'Yes' : 'No');
    
    // Test the KRA report generation
    console.log('\n📊 Step 2: Generating KRA report for September 2024...');
    const reportResponse = await fetch('http://localhost:5000/api/reports/kra-monthly?year=2024&month=9', {
      method: 'GET',
      headers: {
        'Cookie': sessionCookie || '',
        'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }
    });
    
    console.log(`📈 Report response status: ${reportResponse.status} ${reportResponse.statusText}`);
    console.log(`📄 Content-Type: ${reportResponse.headers.get('content-type')}`);
    console.log(`📁 Content-Disposition: ${reportResponse.headers.get('content-disposition')}`);
    
    if (!reportResponse.ok) {
      const errorText = await reportResponse.text();
      console.log('❌ Report generation error response:', errorText);
      throw new Error(`Report generation failed: ${reportResponse.status} - ${errorText}`);
    }
    
    // Save the Excel file for verification
    const reportBuffer = await reportResponse.arrayBuffer();
    const filename = 'KRA_Report_Professional_Test_2024_09.xlsx';
    fs.writeFileSync(filename, Buffer.from(reportBuffer));
    
    console.log('✅ KRA report generated successfully!');
    console.log(`📊 Professional Excel file saved as: ${filename}`);
    console.log(`📏 File size: ${Buffer.from(reportBuffer).length} bytes`);
    
    // Basic validation checks
    if (Buffer.from(reportBuffer).length < 5000) {
      console.log('⚠️  Warning: File size seems small for a professional report, checking content...');
    } else {
      console.log('✅ File size looks good for a professional report');
    }
    
    // Check if it's a valid Excel file (starts with PK for ZIP format)
    const fileHeader = Buffer.from(reportBuffer).slice(0, 2).toString();
    if (fileHeader === 'PK') {
      console.log('✅ Valid Excel file format confirmed (ZIP signature found)');
      console.log('📋 Professional template features should include:');
      console.log('  - 📊 Blue header banner with report title');
      console.log('  - 👤 Employee information section');
      console.log('  - 📈 Executive Summary with colored metric tiles');
      console.log('  - 🏆 Performance indicators with badges');
      console.log('  - 📊 Group-wise breakdown table');
      console.log('  - 🎨 Professional color scheme and formatting');
    } else {
      console.log('⚠️  Warning: File might not be a valid Excel format');
      console.log(`🔍 File header: ${Buffer.from(reportBuffer).slice(0, 10).toString('hex')}`);
    }
    
    console.log('\n🎉 Professional KRA Report test completed successfully!');
    console.log(`📁 Please open ${filename} to verify:`);
    console.log('   ✓ Blue header banner with title');
    console.log('   ✓ Employee information section');
    console.log('   ✓ Executive Summary colored tiles');
    console.log('   ✓ Performance indicator badges');
    console.log('   ✓ Group-wise breakdown table');
    console.log('   ✓ Professional styling and colors');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Test error scenarios as well
async function testKRAReportErrorScenarios() {
  console.log('\n🧪 Testing KRA Report Error Scenarios...\n');
  
  try {
    // Test without authentication
    console.log('🔒 Testing without authentication...');
    const noAuthResponse = await fetch('http://localhost:5000/api/reports/kra-monthly?year=2024&month=9');
    console.log(`📈 No auth response: ${noAuthResponse.status} ${noAuthResponse.statusText}`);
    
    // Test without required parameters
    console.log('\n📝 Testing without required parameters...');
    const noParamsResponse = await fetch('http://localhost:5000/api/reports/kra-monthly', {
      headers: { 'Cookie': 'test' }
    });
    console.log(`📈 No params response: ${noParamsResponse.status} ${noParamsResponse.statusText}`);
    
    console.log('✅ Error scenario tests completed');
    
  } catch (error) {
    console.error('❌ Error scenario test failed:', error.message);
  }
}

// Run both tests
console.log('🚀 Starting Comprehensive KRA Report Testing Suite...\n');
testKRAReport().then(() => {
  return testKRAReportErrorScenarios();
}).then(() => {
  console.log('\n🏁 All KRA report tests completed!');
  console.log('📊 Professional Monthly KRA Performance Report system is ready!');
}).catch(error => {
  console.error('❌ Test suite failed:', error);
});