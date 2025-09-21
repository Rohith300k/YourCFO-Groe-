const fs = require('fs');
const path = require('path');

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
      throw new Error(`Report generation failed: ${reportResponse.status} - ${errorText}`);
    }
    
    // Save the Excel file for verification
    const reportBuffer = await reportResponse.arrayBuffer();
    const filename = 'KRA_Report_Test_2024_09.xlsx';
    fs.writeFileSync(filename, Buffer.from(reportBuffer));
    
    console.log('✅ KRA report generated successfully!');
    console.log(`📊 Excel file saved as: ${filename}`);
    console.log(`📏 File size: ${Buffer.from(reportBuffer).length} bytes`);
    
    // Basic validation checks
    if (Buffer.from(reportBuffer).length < 1000) {
      console.log('⚠️  Warning: File size seems too small, might be corrupted');
    } else {
      console.log('✅ File size looks good');
    }
    
    // Check if it's a valid Excel file (starts with PK for ZIP format)
    const fileHeader = Buffer.from(reportBuffer).slice(0, 2).toString();
    if (fileHeader === 'PK') {
      console.log('✅ Valid Excel file format confirmed (ZIP signature found)');
    } else {
      console.log('⚠️  Warning: File might not be a valid Excel format');
      console.log(`🔍 File header: ${Buffer.from(reportBuffer).slice(0, 10).toString('hex')}`);
    }
    
    console.log('\n🎉 Test completed successfully!');
    console.log(`📁 Please open ${filename} to verify the professional template formatting`);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.stack) {
      console.error('📍 Stack trace:', error.stack);
    }
  }
}

// Test with admin authentication as well
async function testAdminKRAReport() {
  console.log('\n🔐 Testing KRA report with admin authentication...\n');
  
  try {
    // Admin login
    console.log('📋 Step 1: Authenticating as admin...');
    const adminLoginResponse = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123'
      })
    });
    
    if (!adminLoginResponse.ok) {
      throw new Error(`Admin login failed: ${adminLoginResponse.status} ${adminLoginResponse.statusText}`);
    }
    
    const adminSessionCookie = adminLoginResponse.headers.get('set-cookie');
    console.log('✅ Admin authentication successful');
    
    // Get list of employees first
    console.log('\n👥 Step 2: Getting employee list...');
    const employeesResponse = await fetch('http://localhost:5000/api/employees', {
      headers: {
        'Cookie': adminSessionCookie || ''
      }
    });
    
    const employees = await employeesResponse.json();
    console.log(`📋 Found ${employees.length} employees`);
    
    if (employees.length > 0) {
      const firstEmployee = employees[0];
      console.log(`🎯 Testing with employee: ${firstEmployee.name} (ID: ${firstEmployee.id})`);
      
      // Generate report for specific employee
      const reportResponse = await fetch(`http://localhost:5000/api/reports/kra-monthly?year=2024&month=9&employeeId=${firstEmployee.id}`, {
        method: 'GET',
        headers: {
          'Cookie': adminSessionCookie || ''
        }
      });
      
      console.log(`📈 Admin report response status: ${reportResponse.status} ${reportResponse.statusText}`);
      
      if (reportResponse.ok) {
        const reportBuffer = await reportResponse.arrayBuffer();
        const filename = `KRA_Report_Admin_${firstEmployee.name.replace(/\s+/g, '_')}_2024_09.xlsx`;
        fs.writeFileSync(filename, Buffer.from(reportBuffer));
        
        console.log('✅ Admin KRA report generated successfully!');
        console.log(`📊 Admin Excel file saved as: ${filename}`);
        console.log(`📏 File size: ${Buffer.from(reportBuffer).length} bytes`);
      } else {
        const errorText = await reportResponse.text();
        console.log('❌ Admin report generation failed:', errorText);
      }
    }
    
  } catch (error) {
    console.error('❌ Admin test failed:', error.message);
  }
}

// Run both tests
testKRAReport().then(() => {
  return testAdminKRAReport();
}).then(() => {
  console.log('\n🏁 All tests completed!');
}).catch(error => {
  console.error('❌ Test suite failed:', error);
});