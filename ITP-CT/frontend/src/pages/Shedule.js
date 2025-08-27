import React, { useState, useEffect } from 'react';
import { Button, Table, Container, Form, Alert, Spinner } from 'react-bootstrap';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { API_URL1 } from '../constants/URL';
import Header from '../components/Header';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const Shedule = () => {
  const [apiData, setAPIData] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const callGETAPI = async () => {
    try {
      const res = await axios.get(API_URL1);
      console.log('API Data:', res.data);  // Log API data to verify structure
      setAPIData(res.data);
    } catch (error) {
      setError('Error fetching data. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const deleteResource = async (resourceId) => {
    try {
      if (window.confirm('Are you sure you want to delete?')) {
        await axios.delete(`${API_URL1}/${resourceId}`);
        callGETAPI(); // Refresh data after deletion
      }
    } catch (error) {
      setError('Error deleting resource. Please try again.');
    }
  };

  const handleUpdate = (resourceId) => {
    navigate(`/update1/${resourceId}`);
  };

  const handleSearch = (event) => {
    setSearchQuery(event.target.value);
  };

  const calculateTotals = () => {
    let totalPurchaseCost = 0;
    let totalAnnualMaintenanceCost = 0;
    let totalDepreciationCost = 0;
    let totalOperatingCost = 0;
    let totalCost = 0;

    apiData.forEach(resource => {
      const purchaseCost = resource.purchaseCost || 0;
      const annualMaintenanceCost = resource.annualMaintenanceCost || 0;
      const depreciationCost = resource.depreciationCost || 0;
      const operatingCost = resource.operatingCost || 0;
      const resourceTotalCost = purchaseCost + annualMaintenanceCost + depreciationCost + operatingCost;

      totalPurchaseCost += purchaseCost;
      totalAnnualMaintenanceCost += annualMaintenanceCost;
      totalDepreciationCost += depreciationCost;
      totalOperatingCost += operatingCost;
      totalCost += resourceTotalCost;
    });

    return {
      totalPurchaseCost,
      totalAnnualMaintenanceCost,
      totalDepreciationCost,
      totalOperatingCost,
      totalCost,  // Include total cost in the returned object
    };
  };

  const generateReport = async () => {
    const input = document.getElementById('data-table');
    if (input) {
      try {
        const canvas = await html2canvas(input, { useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4'); // Portrait, mm, A4 size
        const imgWidth = 190; // Width of the image in mm
        const pageHeight = 295; // Height of the page in mm
        const imgHeight = canvas.height * imgWidth / canvas.width;
        let heightLeft = imgHeight;

        // Add the image (table) to the first page
        pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        // Add more pages if needed
        while (heightLeft >= 0) {
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 10, -(imgHeight - heightLeft), imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }

        // Calculate total costs
        const totals = calculateTotals();

        // Add the totals to the last page
        pdf.addPage();
        pdf.setFontSize(12);
        pdf.text('Total Costs', 10, 20);
        pdf.text(`Total Purchase Cost: Rs ${totals.totalPurchaseCost.toFixed(2)}`, 10, 30);
        pdf.text(`Total Annual Maintenance Cost: Rs ${totals.totalAnnualMaintenanceCost.toFixed(2)}`, 10, 40);
        pdf.text(`Total Depreciation Cost: Rs ${totals.totalDepreciationCost.toFixed(2)}`, 10, 50);
        pdf.text(`Total Operating Cost: Rs ${totals.totalOperatingCost.toFixed(2)}`, 10, 60);
        pdf.text(`Total Overall Cost: Rs ${totals.totalCost.toFixed(2)}`, 10, 70);  // Include total cost in the PDF

        // Save the PDF
        pdf.save('report.pdf');
      } catch (error) {
        console.error('Error generating report:', error);
      }
    } else {
      console.error('Table not found');
    }
  };

  useEffect(() => {
    callGETAPI();
  }, []);

  const filteredData = apiData.filter((resource) =>
    (resource.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totals = calculateTotals();  // Calculate totals for display

  return (
    <>
      <Header />
      <Container>
        <h2 className="my-4">Resource Schedule Maintenance & Cost</h2>

        {/* Error Message */}
        {error && <Alert variant="danger">{error}</Alert>}

        {/* Loading Spinner */}
        {loading ? (
          <div className="text-center">
            <Spinner animation="border" />
          </div>
        ) : (
          <>
            {/* Search Box */}
            <div className="mb-4">
              <Form.Control
                type="text"
                placeholder="Search by name..."
                value={searchQuery}
                onChange={handleSearch}
              />
            </div>

            {/* Data Table */}
            {filteredData.length > 0 ? (
              <div id="data-table">
                <Table striped bordered hover>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Frequency</th>
                      <th>Last Maintenance Date</th>
                      <th>Next Maintenance Date</th>
                      <th>Note</th>
                      <th>Purchase Cost</th>
                      <th>Annual Maintenance Cost</th>
                      <th>Depreciation Cost</th>
                      <th>Operating Cost</th>
                      <th>Total Cost</th> {/* New column for Total Cost */}
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredData.map((resourceSchedule) => {
                      const totalCost = (resourceSchedule.purchaseCost || 0) + 
                                        (resourceSchedule.depreciationCost || 0) +
                                        (resourceSchedule.annualMaintenanceCost || 0) +
                                        (resourceSchedule.operatingCost || 0);

                      return (
                        <tr key={resourceSchedule._id}>
                          <td>{resourceSchedule.name || '-'}</td>
                          <td>{resourceSchedule.type || '-'}</td>
                          <td>{resourceSchedule.frequency || '-'}</td>
                          <td>{resourceSchedule.lastMaintenanceDate ? new Date(resourceSchedule.lastMaintenanceDate).toLocaleDateString() : '-'}</td>
                          <td>{resourceSchedule.nextMaintenanceDate ? new Date(resourceSchedule.nextMaintenanceDate).toLocaleDateString() : '-'}</td>
                          <td>{resourceSchedule.note || '-'}</td>
                          <td>{resourceSchedule.purchaseCost || '-'}</td>
                          <td>{resourceSchedule.annualMaintenanceCost || '-'}</td>
                          <td>{resourceSchedule.depreciationCost || '-'}</td>
                          <td>{resourceSchedule.operatingCost || '-'}</td>
                          <td>{totalCost.toFixed(2)}</td> {/* Display total cost */}
                          <td>
                            <Button
                              variant="light"
                              style={{ backgroundColor: '#90EE90', color: 'black' }}
                              onClick={() => handleUpdate(resourceSchedule._id)}
                              className="me-2"
                            >
                              Update
                            </Button>
                            <Button
                              variant="danger"
                              style={{ backgroundColor: '#FF6347', color: 'white' }}
                              onClick={() => deleteResource(resourceSchedule._id)}
                            >
                              Delete
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>

                {/* Total Calculation Display */}
               
              </div>
            ) : (
              <p>No resources found.</p>
            )}
          </>
        )}

        {/* Report Generation Button */}
        <Button
          variant="primary"
          className="mb-4"
          onClick={generateReport}
          style={{ backgroundColor: '#EC221F', color: 'black' }}
        >
          Generate PDF Report
        </Button>
      </Container>
    </>
  );
};

export default Shedule;
